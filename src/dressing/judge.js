// How a look is judged for a challenge: four marks out of 25, each with what
// worked and what would help. No pictures here, so it can be tuned on its own.
import { CLOSET, FABRICS, ITEMS } from './catalog.js'
import { swatch } from './color.js'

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
  'low-sneakers': [1, 1, ''], 'chunky-sneakers': [1, 0.9, 'playful'], 'ballet-flats': [0.6, 2, 'romantic'], loafers: [1, 2.3, 'tailored'],
  'pointed-heels': [0.5, 3, 'thin tailored'], 'strappy-heels': [0.2, 3.1, 'thin open romantic'], 'platform-heels': [0.4, 2.6, 'heel statement playful'], 'slingback-heels': [0.3, 2.9, 'thin open romantic'], 'lace-up-heels': [0.2, 2.9, 'thin open statement romantic'], 'ball-heels': [0.3, 2.7, 'heel open statement'],
  'ankle-boots': [1.6, 2.1, 'heel boots tailored'], 'knee-boots': [2.2, 2.2, 'heel boots tailored'], 'thigh-boots': [2.8, 2.5, 'heel boots statement'],
  'top-handle-bag': [0, 2.6, 'tailored'], 'chain-bag': [0, 2.8, ''], 'crescent-bag': [0, 2.1, 'playful'], 'box-clutch': [0, 3.3, 'statement'], 'bucket-bag': [0, 1.9, 'romantic'], 'shoulder-bag': [0, 2, ''], 'canvas-tote': [0, 1.1, ''],
  'chunky-chain': [0, 2.5, 'statement'], 'layered-chains': [0, 2.4, ''], 'crystal-choker': [0, 3.2, 'statement romantic'], 'bib-necklace': [0, 2.5, 'statement playful'], 'pearl-necklace': [0, 2.7, 'romantic'], pendant: [0, 2.2, ''],
  'bangle-stack': [0, 2.3, 'playful'], 'sculpted-cuff': [0, 2.7, 'statement tailored'],
  'wide-brim-hat': [0.3, 2.2, 'statement'], 'head-wrap': [0.5, 1.8, ''], beret: [0.8, 1.9, 'romantic'], 'bucket-hat': [0.4, 0.9, 'playful'], 'ball-cap': [0.3, 0.6, 'playful'],
  'shield-shades': [0, 1.7, 'statement playful shades'], 'round-glasses': [0, 2.1, ''], 'cat-sunglasses': [0, 2, 'playful shades'],
  'opera-gloves': [1, 3.4, 'statement'], 'corset-belt': [0.4, 2.5, 'statement tailored'], 'chain-belt': [0, 2.4, ''], 'slim-belt': [0, 2.1, 'tailored'],
  'neck-scarf': [1, 2.1, 'romantic'], fishnets: [0.3, 1.9, 'playful'], tights: [1, 2.2, ''],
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

export const SCHEMES = {
  neutral: { name: 'Neutrals', fit: 0.8, why: 'Black, white, grey, denim and earth tones go with everything. Different textures keep them from looking flat.' },
  one: { name: 'One color', fit: 1, why: 'One color in several shades makes one long, calm line.' },
  accent: { name: 'One accent', fit: 1, why: 'Quiet neutrals and one color: the eye knows where to look.' },
  near: { name: 'Neighbors', fit: 1, why: 'These colors sit next to each other on the color wheel, so they blend. This is called analogous.' },
  opposite: { name: 'Opposites', fit: 0.95, why: 'These colors sit across from each other on the color wheel, so each makes the other look brighter. This is called complementary.' },
  contrast: { name: 'Contrast', fit: 0.78, why: 'Two colors some way apart. It works best when one is the lead and the other a small touch.' },
  triad: { name: 'Three-way', fit: 0.85, why: 'Three colors spread evenly around the color wheel. Let one lead, and use the others in small touches.' },
  mix: { name: 'Many', fit: 0.45, why: 'Many colors compete here. Choose one to lead, repeat it once, and let the rest be neutral.' },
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
const names = (pieces) => list(pieces.map((p) => p.name))

/** The words for what a look says. how: what gets you there. */
export const MOODS = {
  strong: { name: 'Sure', reads: 'sure of yourself', how: 'Tailored pieces, darker shades and a clear light and dark contrast look sure of themselves.' },
  soft: { name: 'Soft', reads: 'warm and open', how: 'Knit, silk, flowing shapes and lighter shades look warm and open.' },
  bold: { name: 'Bold', reads: 'bold', how: 'One statement piece or one bright color makes a look bold.' },
  calm: { name: 'Calm', reads: 'calm', how: 'Two or three quiet colors and few extras look calm.' },
  play: { name: 'Playful', reads: 'playful', how: 'A print, a bright color or a fun shape makes a look playful.' },
  polish: { name: 'Polished', reads: 'polished', how: 'Dressier shoes, a bag and one piece of jewelry finish a look.' },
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
      id, look, slot: it.slot, name: it.name.toLowerCase(), hue: h, neutral, area: AREA[it.slot] ?? 0.4, small: SMALL.includes(it.slot),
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
  return { pieces, has, share, count, scheme, prints, spread, statements, extras, dressy, missing, bright, moods, warm: pieces.reduce((t, p) => t + p.warm, 0), cloth: [...new Set(pieces.map((p) => p.look.fabric))] }
}

/* ---------- what the place asks for ---------- */

const thin = (r) => r.has('shoes')?.is.has('thin')
const RULES = {
  tailored: { ok: (r) => r.pieces.some((p) => p.area >= 2 && p.is.has('tailored')), yes: 'The tailored piece gives a sharp line.', no: 'Add one tailored piece, such as a blazer, a button shirt or pleated trousers.' },
  long: { ok: (r) => r.pieces.some((p) => p.is.has('long')), yes: 'A long hem is what black tie asks for.', no: 'Black tie usually means a long dress.' },
  grass: { ok: (r) => !thin(r), yes: 'These shoes will not sink into the lawn.', no: 'Thin heels sink into grass. Try flats, a block heel or boots.' },
  notwhite: { ok: (r) => !r.pieces.some((p) => p.area >= 3 && p.look.shade < 12 && p.look.print === 'plain'), yes: 'White is left to the couple.', no: 'White and ivory are for the couple. Choose a color.' },
  bag: { ok: (r) => r.has('bag'), yes: 'There is a bag for what you carry.', no: 'You have things to carry. Add a bag.' },
  statement: { ok: (r) => r.statements.length || r.bright > 0.55, yes: 'There is something to remember.', no: 'This is a night for one statement piece, such as big jewelry or a strong shape.' },
  easy: { ok: (r) => !thin(r), yes: 'The shoes are ready for anything.', no: 'Thin heels are hard work here. Try flats or boots.' },
  walk: { ok: (r) => r.has('shoes') && !r.has('shoes').is.has('thin') && !r.has('shoes').is.has('open'), yes: 'You can walk far in these shoes.', no: 'You walk a lot today. Try sneakers, loafers, flats or boots.' },
  stand: { ok: (r) => !thin(r), yes: 'You can stand all night in these shoes.', no: 'Three hours in thin heels is long. Boots or a platform are kinder.' },
  plain: { ok: (r) => !r.pieces.some((p) => p.area >= 2 && p.look.print !== 'plain'), yes: 'Plain color stays clear from the back row.', no: 'Choose plain colors for the large pieces. Prints flicker on screen.' },
}

/* ---------- the four marks ---------- */

// Each judge gives { part: 0 to 1, good, tip }. tip is empty when there is nothing to add.
function weather(r, w) {
  const [lo, hi] = WARMTH[w.feel]
  const issues = []
  const legs = r.has('legwear')?.is.has('playful') === false || r.pieces.some((p) => p.is.has('boots') && p.id !== 'ankle-boots') || (r.has('bottom') && r.has('bottom').warm > 2) || r.pieces.some((p) => p.is.has('long'))
  if (r.warm < lo) issues.push([(lo - r.warm) / (lo * 0.75 + 1.5), !r.has('outer') ? `Too light for ${w.temp}. Add a coat or jacket, or layer a knit.` : !legs ? `Bare legs are cold at ${w.temp}. Add tights, trousers or tall boots.` : `Still a little cold for ${w.temp}. Wool and knit hold more warm air than cotton or silk.`])
  // A coat can come off again, so its warmth counts for less. In rain and snow it stays.
  const coat = r.has('outer')
  const wet = w.rain || w.snow
  const most = r.pieces.filter((p) => p !== coat).sort((a, b) => b.warm - a.warm)[0]
  const under = Math.max(0, r.warm - (coat?.warm ?? 0) - hi)
  const over = Math.min(0.6, (under + 0.4 * (r.warm - hi - under)) / 6)
  if (r.warm > hi) issues.push([over, coat && wet && most ? `Warm for ${w.temp}. Keep the ${coat.name} for the ${w.rain ? 'rain' : 'snow'}, and wear something lighter than the ${most.name}.` : coat ? `Too warm for ${w.temp}. Leave off the ${coat.name}, or choose a lighter one.` : `Too warm for ${w.temp}. Linen, cotton and silk let the heat out.`])
  const shoes = r.has('shoes')
  if (w.rain) {
    if (shoes?.is.has('open')) issues.push([0.22, 'Open shoes let the rain in. Try boots or loafers.'])
    if (!r.has('outer')) issues.push([0.2, 'Bring a coat or jacket for the rain.'])
    const silk = r.pieces.find((p) => ['outer', 'shoes', 'bag', 'hat'].includes(p.slot) && p.look.fabric === 'silk')
    if (silk) issues.push([0.12, `Silk spots in the rain. Make the ${silk.name} leather or cotton.`])
  }
  if (w.snow && !shoes?.is.has('boots')) issues.push([0.25, 'Snow calls for boots.'])
  if (w.sun && !r.has('hat') && !r.pieces.some((p) => p.is.has('shades'))) issues.push([0.12, 'There is no shade. Add a hat or sunglasses.'])
  if (w.wind && r.has('hat')?.id === 'wide-brim-hat') issues.push([0.12, 'The wind will take that wide brim.'])
  const heavy = ['hot', 'warm'].includes(w.feel) && r.pieces.find((p) => p.area >= 2 && ['wool', 'knit', 'leather'].includes(p.look.fabric))
  if (heavy) issues.push([w.feel === 'hot' ? 0.2 : 0.1, `${upper(FABRICS[heavy.look.fabric].name.toLowerCase())} holds heat. Make the ${heavy.name} ${ITEMS.get(heavy.id).fabrics.find((f) => ['linen', 'cotton', 'silk'].includes(f)) ?? 'a lighter piece'}.`])
  issues.sort((a, b) => b[0] - a[0])
  const layers = [...r.pieces].filter((p) => p.warm >= 1).sort((a, b) => b.warm - a.warm).slice(0, 2)
  const right = r.warm >= lo && r.warm <= hi
  return {
    part: 1 - issues.reduce((t, [cost]) => t + cost, 0),
    good: right ? (['hot', 'warm'].includes(w.feel) ? 'Light enough to stay cool.' : `Warm enough: ${names(layers)}.`) : w.rain && coat ? `The ${coat.name} keeps the rain off.` : '',
    tip: issues[0]?.[1] ?? '',
  }
}

const LEVELS = ['very relaxed', 'casual', 'smart', 'dressy', 'black tie']
function event(r, c) {
  const [lo, hi] = c.dress
  const off = r.pieces.map((p) => ({ p, by: p.dressy < lo ? p.dressy - lo : p.dressy > hi ? p.dressy - hi : 0 })).filter((o) => Math.abs(o.by) > 0.15).sort((a, b) => Math.abs(b.by) * b.p.area - Math.abs(a.by) * a.p.area)
  const mean = off.reduce((t, { p, by }) => t + p.area * (Math.abs(by) - 0.15), 0) / r.pieces.reduce((t, p) => t + p.area, 1)
  const worst = Math.max(0, ...off.map((o) => Math.abs(o.by)))
  const rules = c.rules.map((id) => ({ ...RULES[id], met: !!RULES[id].ok(r) }))
  const broken = rules.filter((x) => !x.met)
  const casual = off.filter((o) => o.by < 0).slice(0, 2)
  const fancy = off.filter((o) => o.by > 0).slice(0, 2)
  const dress = casual.length && (!fancy.length || casual[0] === off[0]) ? `Too casual here: ${names(casual.map((o) => o.p))}.` : fancy.length ? `Dressier than the event: ${names(fancy.map((o) => o.p))}.` : ''
  return {
    part: 1 - mean * 0.8 - worst * 0.14 - broken.length * 0.2 - r.missing.length * 0.3,
    good: rules.find((x) => x.met)?.yes ?? (off.length ? '' : `${upper(LEVELS[Math.round((lo + hi) / 2)])} is right for this event.`),
    tip: r.missing.length ? `The look needs ${list(r.missing)}.` : mean > 0.3 && dress ? dress : broken[0]?.no ?? dress,
  }
}

function goal(r, c) {
  const got = c.moods.map((id) => ({ id, v: clamp(r.moods[id] / 0.7) }))
  const [low, high] = [...got].sort((a, b) => a.v - b.v)
  const mood = (got[0].v + got[1].v) / 2
  const point = r.statements.length === 1 || r.statements.length === 2 ? 1 : r.statements.length > 2 ? 0.45 : r.bright > 0.45 || r.prints.length === 1 ? 0.8 : 0.35
  const finish = 0.5 * +!!r.has('bag') + 0.5 * +(r.extras >= 1 && r.extras <= 3)
  const best = [
    [point, r.statements.length > 2 ? `${r.statements.length} statement pieces compete. Let one be the star.` : 'Best dressed looks have one star. Add a statement piece, or one strong color.'],
    [SCHEMES[r.scheme].fit, SCHEMES[r.scheme].why],
    [finish, r.extras > 3 ? `${r.extras} small extras are a lot. Take one off.` : !r.has('bag') ? 'Finish the look with a bag.' : 'One small extra, such as jewelry or a belt, finishes the look.'],
  ]
  const weak = best.reduce((a, b) => (b[0] < a[0] ? b : a))
  const part = (0.62 * mood + 0.38 * (best.reduce((t, [v]) => t + v, 0) / 3)) * (r.missing.length ? 0.6 : 1)
  return {
    part,
    good: high.v > 0.7 ? `The look reads as ${got.filter((g) => g.v > 0.7).map((g) => MOODS[g.id].reads).join(' and ')}.` : '',
    tip: part > 0.93 ? '' : low.v < 0.8 || low.v < weak[0] ? MOODS[low.id].how : weak[1],
  }
}

function creativity(r) {
  const own = r.count((p) => p.own)
  const levels = r.pieces.filter((p) => p.area >= 1).map((p) => p.dressy)
  const highLow = levels.length > 1 && Math.max(...levels) - Math.min(...levels) >= 0.9
  const colors = { neutral: 0.45, mix: 0.4, one: 0.85, accent: 0.8, near: 1, opposite: 1, contrast: 0.75, triad: 1 }[r.scheme]
  const parts = [
    [0.28, clamp(own / 4), `${own === 1 ? 'One piece' : `${own} pieces`} got a new color, print or fabric.`, 'Make it yours: tap a piece and change its color, print or fabric.'],
    [0.26, colors, `The colors follow a plan: ${SCHEMES[r.scheme].name.toLowerCase()}.`, 'Give your colors a plan: one accent with neutrals, two neighbors, or two opposites on the color wheel.'],
    [0.2, clamp((r.cloth.length - 1) / 3), `${upper(list(r.cloth.slice(0, 3).map((f) => FABRICS[f].name.toLowerCase())))} together give the look texture.`, 'Mix textures: something smooth next to something rough, such as silk with denim or knit with leather.'],
    [0.14, r.prints.length === 1 || (r.prints.length === 2 && r.scheme !== 'mix') || r.statements.length ? 1 : 0.2, r.statements.length ? `The ${r.statements[0].name} makes a statement.` : 'The print adds a story.', 'Try one print or one unusual shape.'],
    [0.12, highLow ? 1 : 0.25, 'Mixing dressy and casual pieces looks personal.', 'Try mixing one dressy piece with one casual piece.'],
  ]
  const by = (score) => parts.reduce((a, b) => (score(b) > score(a) ? b : a))
  const [top, low] = [by((p) => p[0] * p[1]), by((p) => p[0] * (1 - p[1]))]
  const part = parts.reduce((t, [w, v]) => t + w * v, 0) * (r.missing.length ? 0.6 : 1)
  return {
    part,
    good: r.pieces.length && top[1] > 0.6 ? top[2] : '',
    tip: part > 0.93 ? '' : low[3],
  }
}

/**
 * The marks for a look: { total, scheme, marks: { creativity: { value, good, tip }, ... } }.
 * w is one of the challenge's weathers.
 */
export function judge(card, challenge, w) {
  const r = read(card)
  const parts = { creativity: creativity(r), weather: weather(r, w), event: event(r, challenge), goal: goal(r, challenge) }
  const marks = Object.fromEntries(MARKS.map(({ id }) => [id, { ...parts[id], value: r.pieces.length ? Math.round(FULL * Math.max(0.08, clamp(parts[id].part) ** STRICT)) : 0 }]))
  return { marks, scheme: r.scheme, total: MARKS.reduce((t, { id }) => t + marks[id].value, 0) }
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

/** An outfit from the whole wardrobe in colors that were chosen together: { worn, looks }. */
export function houseLook() {
  const by = (slot) => any([...ITEMS.values()].filter((it) => it.slot === slot)).id
  const slots = [...(Math.random() < 0.4 ? ['dress'] : ['top', 'bottom']), 'shoes', ...Object.entries({ outer: 0.55, bag: 0.8, necklace: 0.3, bracelet: 0.2, hat: 0.2, glasses: 0.2, scarf: 0.15, legwear: 0.2, belt: 0.15, gloves: 0.08 }).filter(([, chance]) => Math.random() < chance).map(([s]) => s)]
  const worn = Object.fromEntries(slots.map((s) => [s, by(s)]))
  const lead = any(LEADS)
  const second = Math.random() < 0.5 ? lead : any(LEADS)
  const [ground, other] = [any(NEUTRALS), any(NEUTRALS)]
  const star = any(slots.filter((s) => ['dress', 'top', 'bottom', 'outer'].includes(s)))
  const printed = Math.random() < 0.3 ? any(slots.filter((s) => s !== star)) : null
  const looks = Object.fromEntries(slots.map((s) => {
    const it = ITEMS.get(worn[s])
    const kept = ['necklace', 'bracelet', 'glasses'].includes(s)
    const [color, shade] = kept ? [it.color, it.shade] : s === star ? [lead, 38 + Math.floor(Math.random() * 30)] : ['shoes', 'bag', 'scarf', 'hat'].includes(s) && Math.random() < 0.4 ? [second, 52] : any([ground, ground, other])
    return [worn[s], { color, shade, fabric: any(it.fabrics), print: s === printed && it.printable ? any(['leopard', 'dots', 'stripes', 'check', 'floral']) : 'plain', over: false }]
  }))
  return { worn, looks }
}
/** The best of a few outfits for this challenge. */
export function rivalLook(challenge, w, tries) {
  return Array.from({ length: tries }, houseLook).map((look) => ({ look, total: judge(look, challenge, w).total })).reduce((a, b) => (b.total > a.total ? b : a)).look
}
/** Pieces without facts, for checking after adding some. */
export const unknown = () => CLOSET.flatMap((c) => c.groups.flatMap((g) => g.items)).map((it) => it.id).filter((id) => !FACTS[id])
