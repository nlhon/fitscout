// How a look is judged for a challenge: four marks out of 25. Every point that is
// lost has a reason, and every reason can be explained and put right, in the
// voice of a stylist who teaches. No pictures here, so it can be tuned alone.
import { CLOSET, CLOSET_MEN, FABRICS, fits, isHim, ITEMS } from './catalog.js'
import { swatch } from './color.js'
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
  'swirl-pumps': [0.7, 3.1, 'heel statement tailored'], 'fold-slingbacks': [0.4, 2.8, 'thin open tailored'], 'tie-sandals': [0.2, 3.3, 'thin open romantic'], 'pillow-mules': [0.3, 2.5, 'heel open statement playful'],
  'swirl-knit-boots': [2.2, 2.5, 'heel boots statement'], 'fold-boots': [2.4, 2.7, 'heel boots statement'], 'arch-boots': [1.8, 1.5, 'boots statement playful'], 'riding-boots': [2.4, 1.9, 'boots tailored'], 'spiral-thigh-boots': [2.8, 2.7, 'heel boots statement'],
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
  neutral: { name: 'All neutrals', fit: 0.8, why: 'Black, white, grey, denim, and earth tones carry so little color that they never quarrel with each other, and with nothing bright to look at, the eye settles on shape and texture instead.', use: 'When you dress in neutrals from head to toe, bring together something matte, something with a little shine, and something you want to touch, because that is what keeps a quiet outfit from falling flat.' },
  one: { name: 'One color', fit: 1, why: 'Wearing one color from head to toe is what we call monochromatic, and it is so elegant because nothing cuts your outline in half, so the eye travels straight up to your face.', use: 'On a day when you want to feel taller or calmer, choose one color you love and wear it in several depths, from light to dark.' },
  accent: { name: 'One accent', fit: 1, why: 'You let quiet neutrals set the stage for a single color, and since the eye always goes to the brightest spot first, you are the one deciding what people notice.', use: 'Place your accent wherever you would like the attention to land: a scarf will bring it up to your face, while a bright shoe sends it to your walk.' },
  near: { name: 'Neighbors', fit: 1, why: 'These colors live side by side on the color wheel, which we call analogous, and because they share a base color they melt into each other the way autumn leaves or a sunset do.', use: 'Whenever you are unsure what goes with a favorite color, take one step to either side of it on the color wheel and you will nearly always find a friend for it.' },
  opposite: { name: 'Opposites', fit: 0.95, why: 'These colors face each other across the color wheel, which we call complementary, and each one makes the other look brighter, which is where all that energy comes from.', use: 'The secret with opposites is to wear them in unequal amounts, because a lot of one with just a touch of the other feels chosen, while half and half starts to look like a uniform.' },
  contrast: { name: 'Contrast', fit: 0.78, why: 'These two colors sit a little too far apart to blend and a little too close to spark, so the eye keeps moving back and forth between them.', use: 'When two colors argue, let your favorite take over most of the outfit and shrink the other one down to a shoe or a bag.' },
  triad: { name: 'Three-way', fit: 0.85, why: 'Three colors spread evenly around the color wheel are what we call a triad, and it is a joyful combination as long as one of them clearly leads.', use: 'Interior designers have a lovely rule you can borrow here: give your main color about sixty percent of the look, your second color thirty, and save the last ten for an accent.' },
  mix: { name: 'Many colors', fit: 0.45, why: 'When several colors ask for attention at the same moment, the eye finds nowhere to rest, and people end up remembering the noise when they should be remembering you.', use: 'Choose the color you love most in the outfit, repeat it once somewhere else, and let everything around it go neutral.' },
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
// missing. hint: a nudge towards it. by: the piece that does the work. use: something for real life.
const largest = (r, test) => r.pieces.find(test)
export const MOODS = {
  strong: { name: 'Sure', reads: 'sure of yourself', off: 'Could look more sure of itself', by: (r) => largest(r, (p) => p.is.has('tailored')), does: 'clear lines are often read as clear decisions',
    hint: 'Think about which of your pieces could stand up straight without you in it.',
    why: 'Straight seams, a firm shoulder, and dark placed next to light all draw clear lines, and people tend to read clear lines as clear decisions.', use: 'On a day when you need a little courage, begin with the piece that has the most structure and build everything else around it.' },
  soft: { name: 'Soft', reads: 'warm and open', off: 'Could look warmer', by: (r) => largest(r, (p) => p.is.has('romantic') || ['silk', 'knit', 'wool'].includes(p.look.fabric)), does: 'soft surfaces and shapes that move look approachable',
    hint: 'Think about what you would want to wear for a long hug, and let a little of that in.',
    why: 'Knits, silk, light shades, and shapes that move all look inviting to the touch, and a person who looks touchable usually comes across as approachable too.', use: 'When you would like people to open up to you, wear something soft close to your face, such as a fine knit or a silk scarf.' },
  bold: { name: 'Bold', reads: 'bold', off: 'Could be bolder', by: (r) => r.statements[0] ?? largest(r, (p) => p.vivid > 0.5), does: 'people remember one strong thing',
    hint: 'Ask yourself which piece is whispering when it could be speaking up.',
    why: 'People remember one strong thing far better than ten small ones, so a single brave color or shape gives them something to know you by.', use: 'If a bold piece makes you feel shy, keep everything else quiet and wear it around the house for an hour first, and by the time you leave it will feel like yours.' },
  calm: { name: 'Calm', reads: 'calm', off: 'Could look calmer', by: () => null, does: 'keeping the colors and extras few leaves all the attention on you',
    hint: 'Count how many things are asking to be looked at, and decide which of them you could do without.',
    why: 'Every bright color, print, and extra asks to be looked at, and the fewer of them there are, the sooner attention settles on your face and your words.', use: 'When you are going to be the one talking, keep the brightest part of your outfit close to your face, so that people look where you want them to listen.' },
  play: { name: 'Playful', reads: 'playful', off: 'Could be more playful', by: (r) => largest(r, (p) => p.look.print !== 'plain') ?? largest(r, (p) => p.is.has('playful')), does: 'a little surprise invites people to come and talk to you',
    hint: 'Think about what would make a stranger smile and ask where you found it.',
    why: 'A print, a bright color, or an unexpected shape is a small surprise, and it gives people an easy reason to smile and start talking to you.', use: 'Wear one conversation starter to your next party and let it do half of the introductions for you.' },
  polish: { name: 'Polished', reads: 'polished', off: 'Could look more finished', by: (r) => r.has('bag') ?? largest(r, (p) => ['necklace', 'bracelet', 'belt'].includes(p.slot)), does: 'finishing touches show that you thought it through',
    hint: 'Imagine you have one more minute before you leave the house, and think about where you would spend it.',
    why: 'Shoes, a bag, and one good piece of jewelry may be small, but people read them as care, and care is very often taken for competence.', use: 'Before you walk out of the door, take one last look at your shoes, your bag, and one little extra, because those three are what turn clothes into an outfit.' },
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
  tailored: { ok: (r) => r.pieces.some((p) => p.area >= 2 && p.is.has('tailored')), yes: 'I love that you brought in a tailored piece, because that sharp line speaks for you before you have said a word.', off: 'No tailored piece', why: 'Tailoring holds its own shape at the shoulder and along the seams, and that makes everything around it look more deliberate.', no: 'Look for something that would keep its shape even on a hanger.' },
  long: { ok: (r) => r.pieces.some((p) => p.is.has('long')), yes: 'That floor-length hem is exactly what black tie asks for, and it is a beautiful way to honor the evening.', off: 'No long hem for black tie', why: 'Black tie is a promise to your host that you made an effort, and with a dress, nothing says it more clearly than a long hem.', no: 'Think about where your hem ends, and what an invitation like this one is really asking for.' },
  grass: { ok: (r) => !thin(r), yes: 'Those shoes will stay happily on top of the lawn, which leaves you free to move around and enjoy the party.', off: 'Thin heels on grass', why: 'A thin heel puts all of your weight on one tiny point, so it sinks into the grass and you would spend the whole party on tiptoe.', no: 'Picture yourself crossing that lawn, and ask your shoes how they feel about it.' },
  notwhite: { ok: (r) => !r.pieces.some((p) => p.area >= 3 && p.look.shade < 12 && p.look.print === 'plain'), yes: 'You left white to the couple, and that is good manners written in cloth.', off: 'White at a wedding', why: 'At many weddings white belongs to the couple, and in photographs even a pale cream can pass for it.', no: 'Imagine the group photo, and ask yourself who should be the one in the palest shade.' },
  bag: { ok: (r) => r.has('bag'), yes: 'You thought of a bag for everything you need to carry, so you can walk in with your hands free.', off: 'Nothing to carry things in', why: 'Full hands make anyone look rushed, while a bag lets you arrive with your hands free and your shoulders down.', no: 'Think about everything you need to bring along today, and where it is going to go.' },
  statement: { ok: (r) => r.statements.length || r.bright > 0.55, yes: 'There is something here for people to remember you by, and that is precisely what this room calls for.', off: 'Nothing to remember it by', why: 'In a full room people go home with one picture of you, and a strong shape, a big piece of jewelry, or one brave color lets you decide which picture that will be.', no: 'Ask yourself what people would describe if they had only one sentence for your outfit.' },
  easy: { ok: (r) => !thin(r), yes: 'You can say yes to anything the day brings in those shoes, and that kind of ease is always attractive.', off: 'Thin heels are hard work here', why: 'You look at ease when you truly are at ease, and if you have to watch every step, everyone around you can see it.', no: 'Walk through the day in your mind, one surface at a time, and see where you slow down.' },
  walk: { ok: (r) => r.has('shoes') && !r.has('shoes').is.has('thin') && !r.has('shoes').is.has('open') && (!r.has('shoes').is.has('heel') || r.has('shoes').is.has('boots')), yes: 'Those shoes will carry you as far as you like, and a steady walk is one of the most confident things you can wear.', off: 'Hard shoes for a long walk', why: 'Sore feet change your walk, your posture, and eventually your mood, while a closed shoe with a steady base looks after all three.', no: 'Choose sneakers, loafers, flats, or boots, and the distance will hardly matter.' },
  stand: { ok: (r) => !thin(r), yes: 'You could stand all night in those shoes, so your attention can stay on the music.', off: 'Thin heels for three hours', why: 'Standing still is harder on your feet than walking, and a wider heel helps because it spreads your weight.', no: 'Imagine the last song of the night, and how you would like your feet to feel by then.' },
  plain: { ok: (r) => !r.pieces.some((p) => p.area >= 2 && p.look.print !== 'plain'), yes: 'Your plain colors stay clear all the way to the last row, so people will be watching you and not your clothes.', off: 'A busy print on a big screen', why: 'A fine print can flicker on camera and blur from far away, while a block of plain color stays clear from every seat.', no: 'Picture yourself from the very last row, and notice which part of the outfit turns to noise.' },
}

// The same rule in menswear, where it asks for something else.
const HIS = {
  long: { ok: (r) => !!(r.has('outer')?.item.suit && r.has('bottom')?.item.suit), yes: 'A suit from shoulder to hem is exactly what black tie asks of you, and you wear it well.', off: 'No suit for black tie', why: 'Black tie is a promise to your host that you made an effort, and in menswear nothing says it more clearly than a jacket and trousers that belong together.', no: 'Think about what happens when the top half and the bottom half of a look are clearly made for each other.' },
}
const ruleOf = (id, r) => (r.him && HIS[id]) || RULES[id]

/* ---------- the four marks ---------- */

// The voice is a stylist talking to a client, in whole, flowing sentences. A hint
// asks a question or paints a picture. It never names the piece, color or fabric
// that would win the points, so that trying again stays a game.
// Each judge gives { good, rule, issues }. good: what works. rule: something to
// use in real life. An issue is [cost, short reason, why it matters, hint].
// Costs are shares of the mark, and what is left of 1 becomes the points.
const LAYERS = 'The way to stay warm without losing your shape is to layer in threes, with something thin against your skin, something warm over it, and something on top that keeps out the wind and the rain.'
const BRIMS = ['wide-brim-hat', 'sun-hat', 'bucket-hat', 'ball-cap', 'stitch-cap', 'newsboy-cap', 'felt-fedora']
function weather(r, w) {
  const [lo, hi] = WARMTH[w.feel]
  const issues = []
  const add = (...issue) => issues.push(issue)
  const legs = r.has('legwear')?.is.has('playful') === false || r.pieces.some((p) => p.is.has('boots') && p.id !== 'ankle-boots') || (r.has('bottom') && r.has('bottom').warm > 2) || r.pieces.some((p) => p.is.has('long'))
  if (r.warm < lo) {
    const cost = (lo - r.warm) / (lo * 0.75 + 1.5)
    if (!r.has('outer')) add(cost, `Too light for ${w.temp}`, 'When you are cold your shoulders creep up toward your ears and hide all of your confidence, and since layers work by trapping air between them, two light pieces will often serve you better than one thick one.', 'Step outside in your mind, and notice what you would reach for by the door.')
    else if (!legs) add(cost, `Bare legs at ${w.temp}`, 'Even a wonderful coat cannot make up for bare legs, because when half of you is cold, all of you feels cold.', 'The top half of you is ready for this weather, so see whether the other half agrees.')
    else add(cost, `A little cold for ${w.temp}`, 'Wool and knits are full of tiny pockets of air that hold on to your warmth, while smooth cotton and silk have very few of them.', 'You may not need another piece at all, because the answer could be in what your clothes are made of.')
  }
  // A coat can come off again, so its warmth counts for less. In rain and snow it stays.
  const coat = r.has('outer')
  const wet = w.rain || w.snow
  const most = r.pieces.filter((p) => p !== coat).sort((a, b) => b.warm - a.warm)[0]
  const under = Math.max(0, r.warm - (coat?.warm ?? 0) - hi)
  const over = Math.min(0.6, (under + 0.4 * (r.warm - hi - under)) / 6)
  if (r.warm > hi) add(over, `Too warm for ${w.temp}`, 'When you are too hot you start tugging at your clothes, and people will notice that long before they notice the outfit.', coat && wet && most ? `The ${coat.name} is doing its job in the ${w.rain ? 'rain' : 'snow'}, so think about what is happening underneath it.` : coat ? `Ask yourself how long you would really keep the ${coat.name} on.` : 'Think about which of your fabrics lets the air through, and which one holds on to it.')
  const shoes = r.has('shoes')
  if (w.rain) {
    if (shoes?.is.has('open')) add(0.22, 'Open shoes in the rain', 'Wet feet stay cold for hours and wet leather loses its shape, so a closed shoe is looking after both of you.', 'Picture the first puddle on your way there, and then look down.')
    if (!coat) add(0.2, 'No coat for the rain', 'On a rainy day your coat is the first thing anyone sees, so it deserves to be part of the outfit and never an afterthought.', 'Think about what everyone will see first when you come in from the rain.')
    const silk = r.pieces.find((p) => ['outer', 'shoes', 'bag', 'hat'].includes(p.slot) && p.look.fabric === 'silk')
    if (silk) add(0.12, `Silk ${silk.name} in the rain`, 'Silk and water have a difficult relationship, and a few drops can leave rings that are very hard to get out.', `Keep the shape you chose, and think again about what it is made of.`)
  }
  if (w.snow && !shoes?.is.has('boots')) add(0.25, 'No boots for the snow', 'Snow has a way of slipping over the edge of a low shoe and melting there, and a boot simply closes that gap.', 'Picture your first step into fresh snow, and how deep it goes.')
  if (w.sun && !BRIMS.includes(r.has('hat')?.id) && !r.pieces.some((p) => p.is.has('shades'))) add(0.12, 'No shade from the sun', 'Squinting makes even the kindest face look tense, while a brim or a pair of sunglasses lets it relax and looks after your skin and eyes at the same time.', 'Look up at that sky, and think about what your eyes would ask you for.')
  if (w.wind && ['wide-brim-hat', 'sun-hat', 'felt-fedora'].includes(r.has('hat')?.id)) add(0.12, 'A wide brim in the wind', 'A wide brim catches the wind like a sail, and you would spend the whole day holding on to it.', 'Imagine the first strong gust of wind, and what you would have to hold on to.')
  const heavy = ['hot', 'warm'].includes(w.feel) && r.pieces.find((p) => p.area >= 2 && ['wool', 'knit', 'leather'].includes(p.look.fabric))
  if (heavy) add(w.feel === 'hot' ? 0.2 : 0.1, `${upper(clothName(heavy.look.fabric))} holds the heat`, 'A fabric can only cool you when air is able to pass through it, and that is why linen, with its open weave, stays so comfortable even as it creases.', `Think about the ${heavy.name}, and whether you would still want it against your skin by the afternoon.`)
  const layers = [...r.pieces].filter((p) => p.warm >= 1).sort((a, b) => b.warm - a.warm).slice(0, 2)
  const right = r.warm >= lo && r.warm <= hi
  const hot = ['hot', 'warm'].includes(w.feel)
  return {
    issues,
    good: right ? (hot ? 'You kept this light enough to stay cool, and that comfort shows in the way you carry yourself.' : layers.length && w.feel !== 'mild' ? `You will be warm in the ${names(layers)}, and that means you can stand tall instead of hunching against the cold.` : 'This is just the right weight for a mild day, so you can forget about the weather altogether and enjoy yourself.') : w.rain && coat ? `Thanks to the ${coat.name}, you will arrive looking just as put together as when you left.` : '',
    rule: w.rain || w.snow || ['cool', 'cold'].includes(w.feel) ? LAYERS : hot ? 'When you shop for hot days, read the fabric label before you fall for the cut, because linen, cotton, and silk let the air through in a way that many polyesters never will.' : 'On a mild day, dress for the coldest hour you will spend outside, and choose a top layer that looks just as good over your shoulders as it does on.',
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
      ? [mean * 0.8 + worst * 0.14, `Too casual here: ${which}`, `This is a ${level} room, and people often read the way you dress as a sign of how much the moment matters to you, so matching it is a quiet way of showing respect.`, `Look around this room in your mind, and ask whether the ${which} would feel at home there.`]
      : [mean * 0.8 + worst * 0.14, `Too dressy here: ${which}`, `This is a ${level} room, and when you are much dressier than everyone else, people can feel a distance before you have even said hello.`, `Look around this room in your mind, and ask whether the ${which} would let you relax in it.`])
  }
  if (r.missing.length) issues.push([r.missing.length * 0.3, `Not finished: no ${list(r.missing).replace(/\ba /g, '')}`, 'People take in an outfit as a whole, so if there is a gap, that is the first place the eye will go.', `Something basic is still missing here, so take a look in the mirror from top to toe.`])
  return {
    issues,
    good: met[0]?.yes ?? (off.length ? '' : `You read this ${level} room perfectly, and you look as though you belong in it.`),
    rule: lo + hi > 6 ? 'For a formal evening, give your attention to the length of the hem, the quality of the fabric, and the shoes, because once those three are right the rest falls into place.' : lo + hi > 4.4 ? 'Whenever you are unsure what to wear, picture what people there wear on an ordinary day and go just one step dressier, because one step shows respect while three can start to look like a costume.' : 'For relaxed plans, let the fabric be as casual as you like and keep the fit neat, because that is what separates relaxed from careless.',
  }
}

function goal(r, c) {
  const got = c.moods.map((id) => ({ id, v: clamp(r.moods[id] / 0.7) }))
  const point = r.statements.length === 1 || r.statements.length === 2 ? 1 : r.statements.length > 2 ? 0.45 : r.bright > 0.45 || r.prints.length === 1 ? 0.8 : 0.35
  const scheme = SCHEMES[r.scheme]
  const whole = r.missing.length ? 0.6 : 1
  const third = (0.38 / 3) * whole
  const issues = [
    ...got.map(({ id, v }) => [0.31 * whole * (1 - v), MOODS[id].off, MOODS[id].why, MOODS[id].hint]),
    [third * (1 - point), r.statements.length > 2 ? `${r.statements.length} statement pieces compete` : 'No clear star', 'An outfit works like a good photograph, with one clear focal point and everything else there to support it.', r.statements.length > 2 ? 'If only one piece could keep the spotlight, which one would you choose?' : 'Squint at your look in the mirror, and see whether anything catches your eye first.'],
    [third * (1 - scheme.fit), `Colors: ${scheme.name.toLowerCase()}`, scheme.why, scheme.use],
    r.him
      ? [third * 0.5 * +!(r.has('bag') || r.has('belt')), 'No belt or bag', 'A belt or a bag picks up the leather of your shoes and repeats it higher up, and that little echo is what makes an outfit look planned.', 'Look at the leather of your shoes, and think about where else in the outfit it could appear.']
      : [third * 0.5 * +!r.has('bag'), 'No bag', 'A bag can echo a color or a texture from elsewhere in the look, and that little echo is what makes an outfit feel planned.', 'Look at your hands, and ask whether they are part of the outfit yet.'],
    [third * 0.5 * +!(r.extras >= 1 && r.extras <= 3), r.extras > 3 ? `${r.extras} small extras` : 'No finishing touch', r.extras > 3 ? 'Every extra pulls the eye somewhere new, and once you go past three they begin to cancel each other out.' : 'One small thing near your face or on your wrist tells people that you finished the look on purpose.', r.extras > 3 ? 'Look at your extras one by one, and see which of them you would not miss.' : 'You are one small detail away from finished, so look at your neck, your wrist, and your waist.'],
  ]
  if (whole < 1) issues.push([0.4, 'The look is not finished', 'Until the basics are in place, people will see what is missing before they see what you wanted to say.', `Something basic is still missing here, so take a look in the mirror from top to toe.`])
  const shown = got.filter((g) => g.v > 0.7)
  const by = shown.map((g) => MOODS[g.id].by(r)).find(Boolean)
  const told = shown.length && (MOODS[shown[0].id].by(r) ? shown[0] : shown.find((g) => g.id === 'calm') ?? shown[0])
  return {
    issues,
    good: told ? `You come across as ${list(shown.map((g) => MOODS[g.id].reads))}${by && told.id !== 'calm' ? `, and a lot of that is thanks to the ${by.name}` : ''}, because ${MOODS[told.id].does}.` : '',
    rule: MOODS[[...got].sort((a, b) => a.v - b.v)[0].id].use,
  }
}

const HARMONY = { neutral: 'stay within quiet neutrals', one: 'tell one story from head to toe', accent: 'gather around a single accent', near: 'are neighbors on the color wheel', opposite: 'are opposites that bring out the best in each other', contrast: 'play against each other', triad: 'balance three ways around the wheel', mix: 'are full of life' }
function creativity(r) {
  const own = r.count((p) => p.own)
  const levels = r.pieces.filter((p) => p.area >= 1).map((p) => p.dressy)
  const highLow = levels.length > 1 && Math.max(...levels) - Math.min(...levels) >= 0.9
  const colors = { neutral: 0.45, mix: 0.4, one: 0.85, accent: 0.8, near: 1, opposite: 1, contrast: 0.75, triad: 1 }[r.scheme]
  const cloths = list(r.cloth.slice(0, 3).map(clothName))
  const whole = r.missing.length ? 0.6 : 1
  // [weight, how well, what works, short reason, why it matters, hint]
  const parts = [
    [0.28, clamp(own / 4), `You made ${own === 1 ? 'one piece' : `${own} pieces`} your own, and that is the difference between wearing clothes and having a style.`, own ? `Only ${own} ${own === 1 ? 'piece is' : 'pieces are'} made your own` : 'Everything is as it came off the rack', 'Style is really a series of choices, and once you choose the color and the fabric yourself, the outfit begins to say something that only you would say.', 'Find the piece that feels least like you, and think about what would make it yours.'],
    [0.26, colors, `Your colors ${HARMONY[r.scheme]}, so they look chosen and never accidental.`, r.scheme === 'mix' ? 'Too many colors' : r.scheme === 'contrast' ? 'Two colors that argue' : 'Color could do more', r.scheme === 'mix' || r.scheme === 'contrast' ? SCHEMES[r.scheme].why : 'You are playing it a little safe with color, and one more shade that is related to the first would add depth without adding any risk.', 'Take the color you love most in this look, and ask which other color would make it sing.'],
    [0.2, clamp((r.cloth.length - 1) / 3), `I love how you mixed ${cloths}, because each surface catches the light in its own way and that looks rich even in quiet colors.`, r.cloth.length === 1 ? `Everything is ${cloths}` : 'Room for more texture', 'Texture is the quiet way to be interesting, because something smooth beside something rough gives people a detail to discover when they come closer.', 'Close your eyes and imagine touching each piece, and notice whether they all feel the same.'],
    [0.14, r.prints.length === 1 || (r.prints.length === 2 && r.scheme !== 'mix') || r.statements.length ? 1 : 0.2, r.statements.length ? `The look has a signature of its own, and it comes from the ${r.statements[0].name}.` : 'The print gives this look a signature of its own.', r.prints.length > 1 ? 'The prints compete' : 'No print or special shape', 'One unexpected thing is enough to make an outfit yours, and it works so well precisely because everything around it is calm.', 'Everything here is behaving beautifully, so think about which piece could be allowed to misbehave.'],
    [0.12, highLow ? 1 : 0.25, 'You mixed something dressy with something casual, and it looks confident because you are not hiding behind a dress code.', 'Everything is equally dressy', 'Stylists like to mix high and low, which means putting one dressy piece beside one relaxed piece, and it keeps an outfit from looking as though you bought it as a set.', 'Think about what would happen if one piece had come from a completely different kind of day.'],
  ]
  const top = parts.reduce((a, b) => (b[0] * b[1] > a[0] * a[1] ? b : a))
  const issues = parts.map(([weight, v, , ...words]) => [weight * (1 - v) * whole, ...words])
  if (whole < 1) issues.push([0.4, 'The look is not finished', 'Surprises work best on top of something complete, so it pays to finish the basics first.', `Something basic is still missing here, so take a look in the mirror from top to toe.`])
  return {
    issues,
    good: r.pieces.length && top[1] > 0.6 ? top[2] : '',
    rule: 'When an outfit feels plain, change just one thing about it, whether that is a color, a texture, or a shape, because one change becomes a signature while three can become a costume.',
  }
}

const JUDGES = { creativity: (r) => creativity(r), weather: (r, c, w) => weather(r, w), event: (r, c) => event(r, c), goal: (r, c) => goal(r, c) }

/**
 * The marks for a look: { total, scheme, marks: { creativity: { value, good, rule,
 * issues: [{ lost, label, why, hint }] }, ... } }, where value and every lost add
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
    const shared = real.map(([c, label, why, hint]) => {
      const lost = rest > 0 ? Math.round((left * c) / rest) : 0
      left -= lost
      rest -= c
      return { lost, label, why, hint }
    })
    marks[id] = { ...words, value, issues: shared.filter((x) => x.lost > 0) }
  }
  return { marks, scheme: r.scheme, total: MARKS.reduce((t, { id }) => t + marks[id].value, 0) }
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
    ? { see: `The ${name(belt)} gives the ${name(dress)} a waist, and that lets the eye read the shape as two clear parts.`, use: 'If you own a dress that feels like a sack, try it with a belt before you give up on it, because a waist is often all that it was missing.' }
    : FULL_DRESS.has(dress)
      ? { see: `The ${name(dress)} keeps all of its volume in one place, so whatever you wear over it should stay short or slim and let that shape be the star.`, use: 'The jacket that loves a full skirt best is one that ends right at the waist.' }
      : { see: `The ${name(dress)} draws one long, unbroken line from your shoulder to the hem.`, use: 'When you try on a dress like this, check that the shoulder seam sits right at the end of your own shoulder, because almost everything else can be altered and that is the hardest part to change.' }
  if (!top || !bottom) return null
  if (outer && SHORT.has(outer)) return { see: `The ${name(outer)} ends close to the waist, and that leaves a long, clear line below it.`, use: 'The eye always stops where a hem ends, so choose that spot on purpose and you decide where people look.' }
  if (card.looks[top].over) return { see: `The ${name(top)} hangs over the ${name(bottom)}, which splits the outfit in half and gives it a relaxed feeling.`, use: 'If you tuck in just the front, the split moves up to about one third over two thirds, and most eyes find that more pleasing than an even half.' }
  if (LOOSE.has(top) && LOOSE.has(bottom)) return { see: `The ${name(top)} and the ${name(bottom)} are both roomy, and because you tucked in you kept a waist, which makes all that volume look intentional.`, use: 'Whenever everything you wear is loose, let one narrow point show, whether that is a wrist, an ankle, or your waist.' }
  if (LOOSE.has(top) !== LOOSE.has(bottom)) { const [wide, slim] = LOOSE.has(top) ? [top, bottom] : [bottom, top]; return { see: `You paired the roomy ${name(wide)} with the closer ${name(slim)}, and the two balance each other beautifully.`, use: 'Volume on one half with a closer fit on the other is the easiest balance to repeat, and you can do it tomorrow with clothes you already own.' } }
  return { see: `The ${name(top)} is tucked in, so the outfit divides into about one third above and two thirds below, which is a balance most eyes love.`, use: 'Try it in front of your own mirror by tucking and then untucking the same top, and you will see the whole balance shift.' }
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
