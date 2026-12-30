// Everything the stylist says about a look. judge.js does the counting and names
// each strength and weakness by a key; here each key becomes plain English.
//
// The voice: a senior designer who also knows the psychology of clothes. Whole
// sentences that follow from one another, everyday words, the real pieces and
// colors of this outfit, and always the reason. No riddles, slogans or jokes.
// Talk about the clothes and never the body. A hint says where to look and what
// to ask, but never the piece, color or fabric that would win the points.
import { swatch } from './color.js'
import { ITEMS } from './catalog.js'

/* ---------- words for pieces and colors ---------- */

const list = (words) => (words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const upper = (s) => s.slice(0, 1).toUpperCase() + s.slice(1)
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** The everyday word for a color as it looks at this shade: "cream", "navy", "deep red". */
export function colorWord({ color, shade, fabric }) {
  const { h, c: full, mid } = swatch(color)
  const s = shade / 50 - 1
  const L = s < 0 ? mid + (0.975 - mid) * -s : mid + (0.2 - mid) * s
  const c = full * (1 - 0.8 * Math.abs(s) ** 1.6)
  if (fabric === 'metal' && c <= 0.05) return 'silver'
  if (fabric === 'metal' && h > 55 && h < 110) return 'gold'
  const cool = h > 215 && h < 300
  const at = (...steps) => steps.find(([from]) => L > from)[1]
  if (c < 0.02 || (L < 0.34 && c < 0.05 && !cool)) return at([0.93, 'white'], [0.8, h > 30 && h < 115 && c > 0.004 ? 'cream' : 'pale grey'], [0.62, 'light grey'], [0.45, 'grey'], [0.385, 'charcoal'], [0, 'black'])
  if (c < 0.1) {
    if (cool) return at([0.75, 'pale blue'], [0.46, 'dusty blue'], [0, 'navy'])
    if (h >= 100 && h <= 215) return at([0.85, 'pale green'], [0.62, 'sage green'], [0.42, 'olive green'], [0, 'dark green'])
    if (h >= 25 && h < 100 && !(h < 40 && L > 0.55)) return at([0.86, 'cream'], [0.76, 'sand'], [0.5, c < 0.045 ? 'taupe' : L > 0.58 ? 'camel' : 'brown'], [0.4, 'brown'], [0, 'dark brown'])
    if (h >= 300 && h < 345) return at([0.8, 'pale mauve'], [0.45, 'mauve'], [0, 'plum'])
    return at([0.8, 'blush pink'], [0.55, h >= 25 ? 'clay' : 'dusty pink'], [0, 'burgundy'])
  }
  if (h >= 345 || h < 22) return L > 0.8 ? 'soft pink' : L < 0.45 ? (h > 5 && h < 22 ? 'burgundy' : 'berry') : h > 10 && h < 22 && L < 0.66 ? 'raspberry red' : 'pink'
  if (h < 38) return at([0.7, 'coral'], [0.45, 'red'], [0, 'deep red'])
  if (h < 52) return at([0.73, 'peach'], [0.62, c < 0.14 ? 'terracotta' : 'orange-red'], [0.52, c < 0.14 ? 'terracotta' : 'orange-red'], [0, 'rust'])
  if (h < 68) return at([0.75, 'peach'], [0.6, 'orange'], [0.5, 'rust'], [0, 'brown'])
  if (h < 82) return at([0.84, 'pale gold'], [0.6, 'amber'], [0, 'bronze'])
  if (h < 112) return at([0.93, 'pale yellow'], [0.8, 'yellow'], [0.45, c < 0.135 || L < 0.62 ? 'mustard' : 'yellow'], [0, 'dark olive'])
  if (h < 128) return at([0.9, 'pale lime'], [0.6, 'lime green'], [0, 'deep green'])
  if (h < 155) return at([0.8, 'mint green'], [0.45, 'green'], [0, 'deep green'])
  if (h < 175) return at([0.82, 'mint green'], [0.42, 'emerald green'], [0, 'deep green'])
  if (h < 205) return at([0.82, 'pale aqua'], [0.45, 'teal'], [0, 'deep teal'])
  if (h < 275) return at([0.79, 'sky blue'], [0.45, 'blue'], [0, 'deep blue'])
  if (h < 312) return at([0.74, 'lavender'], [0.45, 'violet'], [0, 'deep violet'])
  if (h < 330) return at([0.76, 'lilac'], [0.45, 'purple'], [0, 'deep purple'])
  return at([0.79, 'orchid pink'], [0.45, 'magenta'], [0, 'berry'])
}

const PRINT = { leopard: 'leopard-print', dots: 'polka-dot', stripes: 'striped', check: 'checked', floral: 'floral', brush: 'brushstroke-print' }
// These names already say what color they are.
const COLORED = /\b(gold|black-dial|steel|cobalt|indigo|brass-buckle|two-tone|ombré|pearls|crystal)\b/i
const many = (p) => /[^s]s$/.test(p.name)
const verb = (p, one, more) => (many(p) ? more : one)
const print = (p) => (p.look.print !== 'plain' && PRINT[p.look.print] && !/striped|print|swirl|damask/.test(p.name) ? `${PRINT[p.look.print]} ` : '')
/** "the cream crew sweater" */
const the = (p) => `the ${COLORED.test(p.name) ? '' : `${colorWord(p.look)} `}${print(p)}${p.name}`
/** "the crew sweater" */
const plain = (p) => `the ${p.name}`
/** "the sweater", once it has been named in full */
const NOUN = { neck: 'roll neck', drape: 'top', bouclé: 'jacket', trucker: 'jacket', gloss: 'puffer' }
const noun = (p) => {
  const last = p.name.split(' ').at(-1)
  return `the ${p.slot === 'dress' ? 'dress' : p.slot === 'bag' ? 'bag' : p.slot === 'shoes' && last !== 'boots' ? 'shoes' : NOUN[last] ?? last}`
}
const CLOTH = { cotton: 'crisp cotton', linen: 'airy linen', denim: 'sturdy denim', silk: 'smooth silk', wool: 'rich wool', knit: 'soft knit', leather: 'sleek leather' }
const FABRIC = { opaque: 'fine jersey', sheer: 'sheer nylon' }
const temp = (w) => w.temp.replace(/ \/ (.*)/, ' ($1)')
// The same look always gets the same words, and another look may get others.
const pick = (seed, options) => options[seed % options.length]
const seedOf = (r) => [...r.pieces.map((p) => p.id + p.look.shade + p.look.color).sort().join()].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) % 99991, 7)

/* ---------- why it works: color, then shape or fabric, then feeling ---------- */

const lightness = (p) => { const { mid } = swatch(p.look.color); const s = p.look.shade / 50 - 1; return s < 0 ? mid + (0.975 - mid) * -s : mid + (0.2 - mid) * s }
function color(r, seed) {
  const seen = r.pieces.filter((p) => p.area >= 0.8 && p.slot !== 'legwear')
  const loud = seen.filter((p) => !p.neutral)
  const quiet = seen.filter((p) => p.neutral)
  const groups = r.hues.map((g) => g.find((p) => p.area >= 0.8)).filter(Boolean)
  if (seen.length < 2) return ''
  if (r.scheme === 'neutral') {
    const [dark, light] = [...seen].sort((a, b) => lightness(a) - lightness(b)).filter((p, i, all) => !i || i === all.length - 1)
    if (lightness(light) - lightness(dark) > 0.3) return pick(seed, [
      `${upper(the(light))} ${verb(light, 'brings', 'bring')} light to this outfit and ${the(dark)} ${verb(dark, 'gives', 'give')} it depth, so it stays interesting without any bright color.`,
      `The contrast between ${the(light)} and ${the(dark)} gives this outfit clear definition, even in quiet colors.`,
    ])
    return `${upper(the(seen[0]))} and ${the(seen[1])} are close in tone, and that gives the whole outfit a calm, considered look.`
  }
  if (r.scheme === 'one' && loud.length > 1) return `${upper(the(loud[0]))} and ${the(loud[1])} belong to the same color family, so the outfit reads as one clear idea.`
  if (r.scheme === 'accent' && loud[1] && quiet[0] && colorWord(loud[0].look) !== colorWord(loud[1].look)) return `${upper(the(loud[0]))} and ${the(loud[1])} are close relatives in color, and because ${the(quiet[0])} ${verb(quiet[0], 'stays', 'stay')} neutral, they stand out together.`
  if (r.scheme === 'accent' && loud[0] && quiet[0]) return loud[1]
    ? `The color of ${the(loud[0])} comes back in ${the(loud[1])}, and because ${the(quiet[0])} ${verb(quiet[0], 'stays', 'stay')} neutral, that repetition looks deliberate.`
    : pick(seed, [
      `${upper(the(loud[0]))} ${verb(loud[0], 'carries', 'carry')} the color in this outfit, while ${the(quiet[0])} ${verb(quiet[0], 'stays', 'stay')} quiet and ${verb(quiet[0], 'lets', 'let')} ${noun(loud[0])} shine.`,
      `Because ${the(quiet[0])} ${verb(quiet[0], 'is', 'are')} so quiet, ${the(loud[0])} ${verb(loud[0], 'becomes', 'become')} the clear focus.`,
    ])
  if (groups.length < 2) return ''
  if (r.scheme === 'near') return `${upper(the(groups[0]))} and ${the(groups[1])} are close to each other on the color wheel, so they blend into something rich and harmonious.`
  if (r.scheme === 'opposite') return `${upper(the(groups[0]))} and ${the(groups[1])} come from opposite sides of the color wheel, so each makes the other look brighter and the outfit is full of energy.`
  if (r.scheme === 'triad' && groups[2]) return `${upper(the(groups[0]))}, ${the(groups[1])} and ${the(groups[2])} are spread evenly around the color wheel, so the outfit feels lively and still balanced.`
  return ''
}
function shape(r, seed, named) {
  const by = (slot) => r.has(slot)
  const vest = by('vest')
  const top = by('top') ?? vest // a vest can be a top of its own
  const [bottom, dress, outer, belt] = ['bottom', 'dress', 'outer', 'belt'].map(by)
  const say = (p) => (named.includes(p.name) ? noun(p) : the(p))
  const [a, b] = r.pieces.filter((p) => p.area >= 1 && CLOTH[p.look.fabric]).filter((p, i, all) => all.findIndex((q) => q.look.fabric === p.look.fabric) === i)
  const [one, two] = a && b ? [`${CLOTH[a.look.fabric]} of ${say(a)}`, `${CLOTH[b.look.fabric]} of ${say(b)}`] : []
  const texture = one && pick(seed >> 2, [
    `The ${one} next to the ${two} adds a contrast in texture that rewards a closer look.`,
    `Setting the ${one} against the ${two} gives the outfit depth, because they catch the light differently.`,
    `The ${one} and the ${two} feel very different, and that makes a simple combination look rich.`,
  ])
  let line = ''
  const under = vest && (by('top') ?? dress)
  if (under) line = `Layering ${say(vest)} over ${say(under)} adds depth, and it draws a clean line down the front of the body.`
  else if (dress) line = belt ? `The ${belt.name} defines the waist of ${say(dress)}, which gives the silhouette a clear shape.`
    : FULL_DRESS.has(dress.id) ? `${upper(say(dress))} ${verb(dress, 'has', 'have')} plenty of volume, and that generous shape is what people will notice first.`
      : `${upper(say(dress))} ${verb(dress, 'falls', 'fall')} in one continuous line, which looks elegant without trying too hard.`
  else if (top && bottom) {
    const [t, u] = [LOOSE.has(top.id), LOOSE.has(bottom.id)]
    if (t !== u) { const [wide, slim] = t ? [top, bottom] : [bottom, top]; line = pick(seed >> 1, [`The roomy shape of ${say(wide)} is balanced by the closer fit of ${say(slim)}, so the outfit feels relaxed but still has structure.`, `Pairing the volume of ${say(wide)} with the neater line of ${say(slim)} keeps the outfit comfortable and well balanced.`]) }
    else if (top.look.over && top !== vest) line = `Wearing ${say(top)} loose over ${say(bottom)} gives the outfit an easy, natural feeling.`
    else if (t) line = `${upper(say(top))} and ${say(bottom)} are both roomy, and tucking in the top keeps the waist visible, so the volume looks intentional.`
    else if (outer && SHORT.has(outer.id)) line = `${upper(say(outer))} ${verb(outer, 'ends', 'end')} near the waist, which leaves a long, clean line below.`
    else line = `Tucking in ${say(top)} creates a clear waistline with a long line below it, a proportion most people find pleasing.`
  }
  return texture && (!line || seed % 3 === 0) ? texture : line
}
const FEEL = {
  strong: ['You are likely to stand a little taller in this, and people tend to read that as confidence.', 'Clothes this decisive have a steadying effect, so you will feel prepared and people will sense it.', 'You will find it easier to speak and move with confidence in clothes like these.'],
  soft: ['There is a warmth to this look that puts people at ease, and you will probably feel more relaxed in it yourself.', 'Soft pieces like these feel comforting to wear, and they make you seem open and easy to talk to.', 'Gentle textures and shapes help the body relax, and people respond to someone who seems comfortable.'],
  bold: ['This is a look that gets noticed, and choosing to be seen can give you a real lift as you walk in.', 'It takes confidence to wear something this striking, and wearing it will help you feel confident too.', 'You have given people something to remember, so you can walk in without needing to try any harder.'],
  calm: ['Nothing here is competing for attention, so you will feel settled and people can focus on you.', 'A look this uncluttered quiets the mind, so you can give people your full attention.', 'The simplicity here is reassuring, and it lets people notice your expression before they notice your clothes.'],
  play: ['There is a sense of fun here that will lift your mood and make you easy to talk to.', 'Clothes with this much spirit tend to lift the mood of the person wearing them and of everyone nearby.', 'This outfit does not take itself too seriously, and that will help you and the people around you relax.'],
  polish: ['The details are taken care of, so you can stop thinking about your clothes and enjoy the moment.', 'People will see the care you took with the details, and knowing that will help you feel composed.', 'You have thought about the small details, and that kind of care makes you feel prepared for anything.'],
}
function works(r, challenge) {
  const seed = seedOf(r)
  const first = color(r, seed)
  const named = r.pieces.filter((p) => first.toLowerCase().includes(p.name)).map((p) => p.name)
  const second = r.missing.length ? '' : shape(r, seed, named)
  const ranked = Object.keys(FEEL).filter((id) => r.moods[id] > (id === 'calm' ? 0.7 : 0.5) && !(id === 'calm' && r.prints.length)).sort((a, b) => challenge.moods.includes(b) - challenge.moods.includes(a) || r.moods[b] - r.moods[a])
  const third = r.missing.length || !ranked.length ? '' : pick(seed, FEEL[ranked[0]])
  return [first, second, third].filter(Boolean).join(' ')
}

/* ---------- strengths, for each mark ---------- */

const READS = { strong: 'confident', soft: 'approachable', bold: 'bold', calm: 'calm', play: 'playful', polish: 'polished' }
const DOES = {
  strong: 'Clear, structured lines are easy for people to read as confidence.', soft: 'Soft fabrics and gentle shapes make people feel welcome.',
  bold: 'People remember one strong idea long after they have forgotten the details.', calm: 'With so few things asking for attention, it stays on your face and your words.',
  play: 'A small surprise in an outfit makes people curious about the person wearing it.', polish: 'People notice finishing touches and take them as a sign of care.',
}
const EVENT = ['relaxed, easy clothes', 'neat, casual clothes', 'smart clothes', 'dressy clothes', 'black tie']
const BELOW = ['relaxed, easy clothes', 'simple, casual clothes', 'smart clothes with some ease to them', 'dressy clothes that are not too grand', 'black tie']
const GOOD = {
  ask: (r, w, ask) => ask.good,
  cool: () => 'This outfit is light enough to keep you cool, and people who are physically comfortable come across as more confident.',
  layers: (r, w, ps) => `${upper(list(ps.map(plain)))} will keep you warm, so you can stand tall and relaxed when others are hunched against the cold.`,
  mild: () => 'This is the right weight for a mild day, so you will be comfortable and can forget about the weather.',
  coat: (r, w, p) => `${upper(plain(p))} will keep the rain off, so you will arrive looking as composed as when you left.`,
  level: () => 'You judged the dress code well, and you will look as though you belong there from the moment you arrive.',
  tailored: (r) => { const p = r.pieces.find((q) => q.area >= 2 && q.is.has('tailored')); return `The clean lines of ${plain(p)} give you an air of authority before you have said anything.` },
  long: (r) => (r.him ? 'A suit is what black tie asks for, and wearing one shows respect for the occasion.' : 'A long hem is what black tie asks for, and it gives your look the sense of occasion this evening deserves.'),
  grass: () => 'Your shoes have enough surface to stay steady on the lawn, so you can move around freely and enjoy the party.',
  notwhite: () => 'You left white to the couple, which is a thoughtful choice that they and their family will appreciate.',
  bag: (r) => `${upper(plain(r.has('bag')))} ${verb(r.has('bag'), 'gives', 'give')} you somewhere to put everything you need, so you can arrive with your hands free and look at ease.`,
  statement: () => 'There is something here for people to remember you by, and in a room full of people that matters.',
  easy: () => 'You can move easily in these shoes, so you will look relaxed whatever the day brings.',
  walk: () => 'You will be able to walk comfortably in these shoes, and a steady, easy walk always looks confident.',
  stand: () => 'These shoes will support you through a long evening of standing, so you can keep your mind on the music.',
  plain: () => 'Your solid colors will look clear from every seat and on the big screen, so the audience can concentrate on you.',
  own: (r, w, { n, changed, designer }) => (designer && changed < 3 ? `You mixed ${plain(designer)} with simpler pieces, and that is how stylists make a designer piece feel personal.` : n < r.pieces.length - 1 || n < 3 ? `You chose your own color or fabric for ${n >= r.pieces.length ? 'every piece' : `${COUNT[n]} of these pieces`}, and that already makes the outfit feel more personal.` : 'You chose your own colors and fabrics almost throughout, so this looks like your personal style and not like something copied from a shop window.'),
  hues: (r) => ({ one: 'Building a whole outfit from one color family takes a good eye, and you have made it look effortless.', accent: 'You were selective with color, and that restraint makes the outfit look carefully planned.', near: 'You chose colors that share a common base, which is a sophisticated way to wear more than one color.', opposite: 'You paired opposite colors, which takes confidence, and here it pays off.', triad: 'Wearing three different colors is not easy, and you have kept them in balance.', contrast: 'You put two unexpected colors together, and it shows that you are willing to experiment.' })[r.scheme],
  cloths: (r) => `Combining ${list(r.cloth.slice(0, 3).map((f) => FABRIC[f] ?? f))} gives the outfit depth, because each one reflects the light in a different way.`,
  signature: (r) => (r.statements.length ? `${upper(plain(r.statements[0]))} ${verb(r.statements[0], 'gives', 'give')} this look a character of its own.` : 'The print gives this look a character of its own.'),
  highlow: () => 'You mixed something dressy with something relaxed, and that contrast makes the outfit look modern and confident.',
  moods: (r, w, { shown, by, told }) => `You come across as ${list(shown.map((id) => READS[id]))}${by ? `, and ${plain(by)} ${verb(by, 'plays', 'play')} a large part in that` : ''}. ${DOES[told]}`,
}

/* ---------- what holds a look back ---------- */

// [what to look at, why it matters, hint]. The first is a few words that can
// follow "The next thing to think about is".
const GAP = 'Before anything else, check the outfit from head to toe and see what is not there yet.'
const COLORS = {
  neutral: ['how the colors work together', 'The colors are quiet and they agree with each other, but nothing draws the eye yet. Even a neutral outfit needs one point of interest, or it can look unfinished.', 'Think about where you would like people to look first, and whether anything leads them there.'],
  opposite: ['how much of each color you wear', 'These are strong opposite colors, and they are close to competing. Opposites look best when one clearly leads and the other plays a smaller part.', 'Notice which color takes up the most space, and ask whether it is the one you want people to remember.'],
  triad: ['how much of each color you wear', 'Three colors can look wonderful together, but here no single one is clearly in charge. When one color leads, the other two have something to support.', 'Decide which of the three colors matters most to you, and compare how much space each of them takes up.'],
  contrast: ['how the two main colors work together', 'The two main colors are too different to blend and not different enough to look like a deliberate contrast. The eye keeps moving between them, and that makes the outfit feel a little restless.', 'Decide which of the two colors you would keep, and then think about what would suit it better.'],
  mix: ['the number of colors', 'There are several strong colors here, and they all ask for attention at once. When the eye has nowhere to rest, people remember the colors and not the person wearing them.', 'Choose the color you care about most, and ask what each of the others is adding.'],
}
// For a goal that is almost met.
const NEARLY = {
  strong: ['how to look even more confident', 'The confidence you want is already here, and you could take it a little further. Clear seams, a firm shoulder and strong contrast all add to it.', 'Find the piece with the least structure, and think about what it is adding to the outfit.'],
  soft: ['how to look even more approachable', 'The look already has some warmth, and there is room for a little more. Soft textures, lighter shades and shapes that move all make us seem more approachable.', 'Look at what is closest to your face, and ask whether it invites people in.'],
  bold: ['how to be a little bolder', 'You already have a bold idea here, and it could go further. People remember one strong idea best when it is taken all the way.', 'Choose the piece you would most like people to remember, and think about how it could do more.'],
  calm: ['how to look calmer', 'The look is nearly as calm as your goal asks for, but one or two things still pull at the eye. The fewer there are, the sooner people focus on you.', 'Count the things that catch your eye, and decide which of them you could do without.'],
  play: ['how to be more playful', 'There is already some fun in this look, and it could take a little more. A small surprise gives people an easy way to start a conversation with you.', 'Think about where one unexpected detail would make you smile.'],
  polish: ['how to look more polished', 'The look is almost as polished as your goal asks for. What is left is in the small things, because people read finishing touches as a sign of care.', 'Imagine you have one more minute before you leave, and think about what you would use it for.'],
}
const FIX = {
  ask: (r, w, ask) => [ask.area, ask.why, ask.hint],
  light: (r, w) => ['how to stay warm', `This outfit is too light for ${temp(w)}. When we are cold we tend to raise our shoulders and fold our arms, and that hides both the clothes and your confidence.`, 'Think about the moment you step outside, and what you would wish you had with you.'],
  legs: (r, w) => ['how to keep your legs warm', `The upper half of this outfit is ready for ${temp(w)}, but your legs are not. When one part of the body is cold, all of you feels cold, however good the coat is.`, 'Look at the lower half of your outfit, and think about how it could be warmer.'],
  thinner: (r, w) => ['how warm each layer is', `You are nearly there, but this is still a little light for ${temp(w)}. Warmth depends on the fabric as much as on the number of layers, because some fabrics hold warm air close to you and others let it escape.`, 'Go through your layers one at a time, and think about how well each fabric holds the heat.'],
  heat: (r, w, { coat, wet, most }) => ['how to stay cool', `This is too warm for ${temp(w)}. When we overheat we become restless and keep adjusting our clothes, and people notice that before they notice the outfit.`, coat && wet && most ? `${upper(plain(coat))} ${verb(coat, 'is', 'are')} useful in this weather, so think about what you are wearing underneath.` : coat ? `Think about how long you would really want to keep ${plain(coat)} on.` : 'Look at your heaviest piece, and ask yourself whether air can pass through it.'],
  wetfeet: () => ['how your shoes will handle the rain', 'Open shoes let the rain straight in. Wet feet stay cold for hours, and it is hard to feel at your best when you are uncomfortable.', 'Imagine stepping around the first puddle, and then think about your shoes.'],
  nocoat: () => ['what you wear over the outfit in the rain', 'You have nothing to keep the rain off. On a wet day the outer layer is the first thing people see, so it deserves as much thought as the clothes beneath it.', 'Think about what people will see first when you come in from the rain.'],
  wetsilk: (r, w, p) => [`how ${plain(p)} will handle the rain`, `${upper(plain(p))} ${verb(p, 'is', 'are')} made of silk, and rain can leave marks on silk that are very difficult to remove. A beautiful fabric only works when it suits the conditions.`, `The shape of ${plain(p)} is right, so think about whether the material is.`],
  snow: () => ['how your shoes will handle the snow', 'Snow slips easily over the top of a low shoe and melts inside it. Once your feet are cold and wet, it is hard to enjoy anything else.', 'Imagine stepping into fresh snow, and how high it would reach.'],
  sun: () => ['how to protect your eyes from the sun', 'There is nothing here to shade your face. Bright sun makes us squint, and squinting can look like tension or worry even when we feel happy.', 'Think about what would let you look up comfortably on a day this bright.'],
  gust: (r) => ['how your hat will handle the wind', `The wide brim of ${plain(r.has('hat'))} will catch the wind. You would spend the day holding on to it, and that makes it difficult to look relaxed.`, 'Think about which part of your outfit the wind would reach first.'],
  heavy: (r, w, p) => [`the fabric of ${plain(p)}`, `${upper(plain(p))} ${verb(p, 'is', 'are')} made of ${FABRIC[p.look.fabric] ?? p.look.fabric}, which holds heat close to the skin. On a warm day the most comfortable fabrics are the ones that let air pass through.`, `Imagine wearing ${plain(p)} a few hours from now, and think about how the fabric would feel.`],

  tailored: () => ['the structure of your main pieces', 'None of your main pieces has a firm, tailored shape yet. Tailoring holds a clean line at the shoulder and along the seams, and people tend to read that structure as confidence and competence.', 'Look at your main pieces, and think about where a little more structure would help you.'],
  long: (r) => (r.him
    ? ['what black tie asks of a suit', 'Black tie calls for a suit, and this outfit does not read as one yet. Dressing to the code tells your hosts that their evening matters to you.', 'Compare the upper and lower halves of your outfit, and ask whether they were made for each other.']
    : ['the length of your outfit', 'Black tie traditionally calls for a long hem, and this outfit does not have one yet. Dressing to the code tells your hosts that their evening matters to you.', 'Notice where your outfit ends, and think about what a black tie invitation is asking for.']),
  grass: () => ['how your shoes will handle the lawn', 'Thin heels sink into grass, because all of your weight rests on one small point. You would spend the party thinking about your balance when you could be enjoying the company.', 'Imagine walking across the lawn, and think about how much of your shoe touches the ground.'],
  notwhite: () => ['how pale your main piece is', 'One of your main pieces is close to white. At many weddings white is kept for the couple, and in photographs even a pale cream can look like it.', 'Imagine the group photograph, and think about who should be wearing the palest color.'],
  bag: () => ['how you will carry your things', 'You have things to bring today and nowhere to put them. Full hands make anyone look rushed, while free hands help you look calm and prepared.', 'Think about everything you need to have with you, and where it will go.'],
  statement: () => ['what people will remember', 'This is a tasteful outfit, but nothing in it stands out yet. In a busy room people usually remember one clear detail about each person, and you can choose what that will be.', 'Imagine someone describing your outfit to a friend, and think about what they would mention.'],
  easy: () => ['how easily you can move in your shoes', 'Thin heels will be hard work on a day like this. When you have to think about every step, it shows in your posture and in your face.', 'Go through the plans for the day, and think about every surface you will be walking on.'],
  walk: () => ['how far you can walk in your shoes', 'These shoes are not made for a long walk. Sore feet change the way you stand and, before long, they change your mood as well.', 'Think about how your feet will feel at the end of the walk, and what would support them better.'],
  stand: () => ['how long you can stand in your shoes', 'Thin heels are difficult to stand in for three hours. Standing still is harder on the feet than walking, because the pressure never moves.', 'Think about how your weight rests on your shoes, and how that will feel by the last song.'],
  plain: () => ['how your clothes will look on screen', 'A print on a large piece can flicker on camera and blur from a distance. That pulls attention away from what you are saying.', 'Imagine seeing yourself from the back row, and notice what your eye goes to first.'],
  casual: (r, w, { off, level, slight }) => ['the dress code', `${upper(list(off.map(plain)))} ${off.length > 1 ? 'feel' : verb(off[0], 'feels', 'feel')} ${slight ? 'a little ' : ''}too relaxed for this event, which calls for ${EVENT[level]}. ${slight ? 'It is a small difference, but people do take our clothes as a sign of how much an occasion matters to us.' : 'People often take our clothes as a sign of how much an occasion matters to us, so matching the dress code is a way of showing respect.'}`, `Imagine ${list(off.map(noun))} beside what the other guests are wearing, and think about how well ${off.length > 1 || many(off[0]) ? 'they fit' : 'it fits'} in.`],
  formal: (r, w, { off, level, slight }) => ['the dress code', `${upper(list(off.map(plain)))} ${off.length > 1 ? 'feel' : verb(off[0], 'feels', 'feel')} ${slight ? 'a little ' : ''}too formal for this event, which calls for ${BELOW[level]}. ${slight ? 'It is a small difference, but people find it easier to approach us when we are dressed much as they are.' : 'When we are much more dressed up than everyone else, it can create a distance before the conversation has even begun.'}`, `Imagine ${list(off.map(noun))} beside what everyone else is wearing, and think about whether you would feel relaxed.`],
  missing: (r) => ['how to finish the outfit', `This outfit still needs ${list(r.missing)}. People take in a whole look at once, so if something is missing, that is what they notice first.`, GAP],
  unfinished: () => ['how to finish the outfit', 'The outfit is not complete yet, so your ideas do not have a chance to come through. Once the basics are in place, people can see what you wanted to say.', GAP],

  strong: (r, w, v) => v > 0.7 ? NEARLY.strong : ['how to look more confident', 'Your goal calls for confidence, and this look is still a little gentle for that. Straight seams, a firm shoulder and strong contrast all create clear lines, and we tend to trust people whose clothes look decisive.', 'Find the piece with the least structure, and think about what it is adding to the outfit.'],
  soft: (r, w, v) => v > 0.7 ? NEARLY.soft : ['how to look more approachable', 'Your goal calls for warmth, and this look keeps people at a slight distance. Soft textures, lighter shades and shapes that move make us seem more approachable.', 'Look at what is closest to your face, and ask whether it invites people in.'],
  bold: (r, w, v) => v > 0.7 ? NEARLY.bold : ['how to be a little bolder', 'Your goal is to be noticed, and this look is still playing it safe. People remember one strong idea far better than several small ones.', 'Choose the piece you would most like people to remember, and think about how it could do more.'],
  calm: (r, w, v) => v > 0.7 ? NEARLY.calm : ['how to look calmer', 'Your goal calls for calm, and there is a lot going on in this look. Bright colors, prints and extras all ask for attention, so it takes people longer to focus on you.', 'Count the things that catch your eye, and decide which of them you could do without.'],
  play: (r, w, v) => v > 0.7 ? NEARLY.play : ['how to be more playful', 'Your goal calls for a sense of fun, and this look is still a little serious. A small surprise lifts the mood and gives people an easy way to start a conversation with you.', 'Think about where one unexpected detail would make you smile.'],
  polish: (r, w, v) => v > 0.7 ? NEARLY.polish : ['how to look more polished', 'Your goal calls for polish, and this look needs a little more finishing. Shoes, a bag and one well-chosen extra may be small, but people read them as a sign of care.', 'Imagine you have one more minute before you leave, and think about what you would use it for.'],
  star: () => ['a clear focal point', 'Nothing in this outfit clearly leads. A good outfit works like a good photograph, with one thing to look at first and everything else supporting it.', 'Look at the outfit quickly, look away, and ask yourself what you remember.'],
  stars: (r) => ['the number of standout pieces', `There are ${COUNT[r.statements.length] ?? 'many'} standout pieces here, and they compete with one another. When everything is special, people do not know where to look, and each piece loses some of its effect.`, 'If only one of these pieces could have the attention, think about which one you would choose.'],
  color: (r) => COLORS[r.scheme] ?? COLORS.neutral,
  nobelt: () => ['how your shoes connect to the rest', 'Nothing connects your shoes to the rest of the outfit yet. When a material or color appears twice, the whole look seems more planned.', 'Look at the material of your shoes, and think about where else it could appear.'],
  nobag: () => ['what you are carrying', 'Your hands are empty, and that leaves the outfit slightly unfinished. Something you carry can repeat a color or texture from elsewhere and tie the look together.', 'Look at your hands, and think about whether they are part of the outfit yet.'],
  extra: () => ['a finishing touch', 'The clothes are in place, but there is no finishing touch. One small detail tells people that you completed the look on purpose.', 'Look at the outfit from the neck down to the wrists, and see where it feels a little bare.'],
  extras: (r) => ['the number of accessories', `You are wearing ${COUNT[r.extras] ?? 'many'} accessories, and each one pulls the eye somewhere new. After about three they begin to cancel each other out.`, 'Consider your accessories one at a time, and ask which of them you would miss.'],

  own: (r, w, { changed: n, clash, all, designer }) => clash ? ['how your new colors work together', `Choosing your own colors is a good habit, but ${clash === 1 ? 'one of them pulls' : `${COUNT[clash]} of them pull`} away from the rest of this outfit. A change adds the most when it belongs with what is around it.`, 'Compare each color you chose with the main color of the outfit, and notice where they stop agreeing.']
    : all ? ['how to make a designer look your own', 'These pieces look exactly as the designer intended, and they are beautiful together, but we do not see much of you yet. Personal style shows in what you combine.', 'Imagine this look had to fit into your everyday life, and think about what would change.']
    : ['how to make more of the pieces your own', `${n ? `You have changed ${COUNT[n]} of these pieces, and the rest are just as they came.` : designer ? 'Mixing a designer piece with simpler ones is a creative choice, but each piece is still just as it came from the store.' : 'Every piece here is just as it came from the store.'} Personal style comes from the choices you make, and color and fabric are the easiest places to begin.`, 'Find the piece that feels least like you, and think about what would change that.'],
  safe: () => ['your use of color', 'The colors work well together, but they are a safe choice. A little more variety would give the outfit more depth and show more of your personality.', 'Look at your main color, and think about what could sit beside it and make it look richer.'],
  quiet: () => ['how to keep quiet colors interesting', 'Quiet colors are elegant, but they need something else to hold our attention. Without that, a refined outfit can start to look a little flat.', 'Imagine this outfit in a black and white photograph, and think about what would still catch your eye.'],
  hues: (r) => COLORS[r.scheme],
  texture: (r) => ['the mix of fabrics', `${r.cloth.length === 1 ? `Everything here is made of ${FABRIC[r.cloth[0]] ?? r.cloth[0]}, so the surface looks the same all over.` : 'You have started to mix your fabrics, and you could take that further.'} A contrast between smooth and rough, or matte and shiny, adds interest without adding any color.`, 'Imagine running your hand over each piece, and notice which ones would feel the same.'],
  prints: () => ['how the prints work together', 'The prints in this outfit are competing with each other. Patterns ask for a lot of attention, so each one needs some quiet space around it.', 'Think about which print you would keep if you could only keep one.'],
  signature: () => ['something unexpected', 'Everything here is in good taste, but nothing surprises us. One unusual detail is often enough to turn a nice outfit into a memorable one.', 'Think about which part of the outfit could take a small risk.'],
  highlow: () => ['the balance of dressy and relaxed', 'All of these pieces are equally dressy, so the outfit can look as if it was bought as a set. Designers often mix something refined with something relaxed, because the contrast feels more natural and personal.', 'Think about which piece could come from a slightly different occasion.'],
}

/* ---------- for real life: the style lesson ---------- */

export const COLOR_LESSON = {
  neutral: 'Black, white, grey, denim and earth tones contain very little color, so they are easy to combine. With no bright color to look at, people notice shape and texture instead. When you wear only neutrals, choose at least two different textures so the outfit does not look flat.',
  one: 'Wearing one color from head to toe is called a monochromatic look. It appears elegant because nothing interrupts the line of the outfit. To try it yourself, choose a color you love and wear it in several depths, from light to dark.',
  accent: 'The eye goes to the brightest color first, so a single accent lets you decide what people notice. A colorful scarf brings attention up to your face, for example, while a colorful shoe draws it down.',
  near: 'Colors that sit next to each other on the color wheel are called analogous. They share a common base, so they blend as naturally as the colors in a sunset. If you are not sure what goes with a favorite color, try one of its neighbors.',
  opposite: 'Colors that face each other on the color wheel are called complementary, and each one makes the other look brighter. They work best in unequal amounts, so wear a lot of one and only a little of the other.',
  contrast: 'Some colors are too far apart to blend and too close together to look like clear opposites. If you love both, let one of them fill most of the outfit and use the other for something small, such as your shoes or bag.',
  triad: 'Three colors spaced evenly around the color wheel are called a triad. To keep them balanced, try a rule from interior design and use about sixty percent of the first color, thirty percent of the second and ten percent of the third.',
  mix: 'When several bright colors appear together, the eye has nowhere to rest. An easy solution is to choose one color, repeat it once somewhere else in the outfit, and keep everything around it neutral.',
}
const RULE = {
  layers: 'To stay warm and keep your shape, think in three layers. Start with something thin against the skin, add something warm over it, and finish with a layer that keeps out the wind and rain.',
  hot: 'When you shop for hot weather, read the fabric label before you decide on the cut. Linen, cotton and silk let air through, while many polyesters hold the heat in.',
  mild: 'On a mild day, dress for the coldest hour you expect to be outside. Choose a top layer that looks as good over your shoulders as it does when you wear it properly.',
  formal: 'For a formal evening, concentrate on three things: the length of the hem, the quality of the fabric and the shoes. When those are right, the rest is much easier.',
  smart: 'If you are not sure what to wear to an event, picture what people wear there on an ordinary day and dress one step above that. One step shows respect, while three steps can look like a costume.',
  casual: 'For relaxed plans, choose fabrics as casual as you like but pay attention to the fit. A good fit is what separates relaxed from careless.',
  one: 'When an outfit feels plain, change only one thing about it, such as a color, a texture or a shape. One change becomes a signature, while three can begin to look like a costume.',
  strong: 'On a day when you need courage, start with the piece that has the most structure and build the rest of the outfit around it.',
  soft: 'When you want people to open up to you, wear something soft near your face, such as a fine knit or a silk scarf.',
  bold: 'If a bold piece makes you feel shy, keep everything else simple and wear it at home for an hour first. By the time you go out, it will feel familiar.',
  calm: 'When you are the one speaking, keep the brightest part of your outfit near your face, so that people look at you while they listen.',
  play: 'Try wearing one piece that invites a question to your next party. It gives people an easy way to start talking to you.',
  polish: 'Before you leave the house, take one last look at your shoes, your bag and one accessory. Those three details do the most to make an outfit look finished.',
}
const LOOSE = new Set(['boxy-tee', 'crew-sweater', 'drape-top', 'wide-jeans', 'pleated-trousers', 'cargo-pants', 'wrap-trousers', 'column-trousers', 'rib-hoodie', 'slash-sweater', 'pleat-trousers', 'crease-trousers', 'pleated-midi', 'bubble-skirt', 'boxy-crew', 'camp-shirt', 'wide-pleats', 'field-cargos', 'work-trousers', 'pleated-brown'])
const SHORT = new Set(['teddy-crop', 'crop-jacket', 'bomber', 'faux-fur', 'rib-capelet', 'bubble-boucle', 'quilt-puffer', 'bubble-navy', 'gloss-puffer', 'stripe-puffer', 'braid-jacket', 'suede-trucker', 'racing-bomber', 'biker-jacket', 'cloud-puffer', 'chore-jacket'])
const FULL_DRESS = new Set(['knit-cape-dress', 'balloon-mini', 'skater-dress', 'tiered-maxi', 'shirt-dress'])
/** What the shapes teach. It gives no points. */
export function proportion(card) {
  const { top, bottom, dress, outer, belt } = card.worn
  const name = (id) => ITEMS.get(id).name.toLowerCase()
  if (dress) return belt ? 'A belt gives a dress a waist, so the eye reads it as two clear parts. If you own a dress that feels shapeless, try it with a belt before you give up on it.'
    : FULL_DRESS.has(dress) ? `A dress with volume, like the ${name(dress)}, looks best when the pieces around it stay short or slim. A jacket that ends at the waist is usually the easiest match.`
      : `A dress like the ${name(dress)} creates one long line from the shoulder to the hem. When you try one on, check the shoulder seam first, because most other things can be altered easily and the shoulders cannot.`
  if (!top || !bottom) return ''
  if (outer && SHORT.has(outer)) return 'The eye stops where a hem ends, so a short jacket draws attention to the waist and leaves a long line below. Choose where your hems end, and you choose where people look.'
  if (card.looks[top].over) return 'An untucked top divides an outfit roughly in half, which looks relaxed. If you tuck in only the front, the division moves up to about one third above and two thirds below, and most people find that more pleasing.'
  if (LOOSE.has(top) && LOOSE.has(bottom)) return 'When everything you wear is loose, let one narrow point show, such as a wrist, an ankle or the waist. It tells people that the volume is a choice.'
  if (LOOSE.has(top) !== LOOSE.has(bottom)) return 'Wearing volume on one half and a closer fit on the other is the easiest kind of balance to repeat. You can try it tomorrow with clothes you already own.'
  return 'A tucked-in top divides the outfit into about one third above and two thirds below, a proportion that artists and designers have used for centuries. Try tucking and untucking the same top in front of a mirror, and you will see how much changes.'
}

/* ---------- all of it, for one judged look ---------- */

/**
 * The words for what judge() found: { works, change: { why, hint, mark, lost },
 * marks: { creativity: { good, why, hint, also }, ... }, lesson: { color, shape, rule } }.
 * change is the most useful thing to fix, and its mark does not repeat it.
 */
export function explain(card, challenge, w, judged) {
  const { look: r, marks } = judged
  const said = (x) => { const [area, why, hint] = FIX[x.key](r, w, x.detail); return { area, why, hint } }
  const ids = Object.keys(marks)
  const low = ids.reduce((m, n) => (marks[n].value < marks[m].value ? n : m))
  const words = {}
  for (const id of ids) {
    const { good, issues, fresh } = marks[id]
    const all = issues.map(said).filter((x, i, every) => every.findIndex((y) => y.area === x.area) === i)
    const [main, ...more] = all
    const next = more.slice(0, 2).map((x) => x.area)
    words[id] = { good: [good && GOOD[good[0]](r, w, good[1]), fresh > 0 && `You ${good ? 'also wore' : 'wore'} pieces you have not used lately, and trying something new earned you ${fresh === 1 ? 'an extra point' : `${COUNT[fresh]} extra points`}.`].filter(Boolean).join(' '), why: main?.why ?? '', hint: main?.hint ?? '', also: next.length ? `The next ${next.length > 1 ? 'things' : 'thing'} to think about ${next.length > 1 ? 'are' : 'is'} ${list(next)}.` : '' }
  }
  const best = ids.reduce((m, n) => (marks[n].value > marks[m].value ? n : m))
  const change = words[low].why ? { mark: low, why: words[low].why, hint: words[low].hint, lost: marks[low].issues.reduce((t, x) => t + x.lost, 0) } : null
  return { works: works(r, challenge) || words[best].good || 'You have made a start, and the outfit will come into focus as you add to it.', change, marks: words, lesson: { color: COLOR_LESSON[r.scheme], shape: proportion(card), rule: RULE[marks[low].rule] } }
}
/** Every key there are words for, so that a check can find a missing one. */
export const KEYS = { good: Object.keys(GOOD), fix: Object.keys(FIX), rule: Object.keys(RULE) }
