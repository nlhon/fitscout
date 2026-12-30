// Named colors: soft neutrals, dusty tones, then a full turn of brights.
// h and c are OKLCH hue and chroma; mid is the lightness at the middle of the
// shade slider, so yellow is yellow there and not mustard.
const bright = 'Pink Blush Red Tomato Orange Amber Gold Yellow Lime Leaf Green Emerald Teal Turquoise Cyan Sky Azure Blue Cobalt Indigo Violet Purple Orchid Magenta'.split(' ')

export const SWATCHES = [
  { name: 'Grey', h: 0, c: 0, mid: 0.6 },
  { name: 'Stone', h: 85, c: 0.018, mid: 0.68 },
  { name: 'Sand', h: 82, c: 0.055, mid: 0.76 },
  { name: 'Camel', h: 70, c: 0.09, mid: 0.66 },
  { name: 'Cocoa', h: 50, c: 0.06, mid: 0.48 },
  { name: 'Clay', h: 38, c: 0.1, mid: 0.6 },
  { name: 'Rose', h: 12, c: 0.09, mid: 0.7 },
  { name: 'Mauve', h: 330, c: 0.06, mid: 0.62 },
  { name: 'Slate', h: 255, c: 0.07, mid: 0.56 },
  { name: 'Sage', h: 145, c: 0.05, mid: 0.66 },
  { name: 'Olive', h: 112, c: 0.08, mid: 0.56 },
  { name: 'Mustard', h: 88, c: 0.13, mid: 0.72 },
  ...bright.map((name, i) => {
    const h = i * 15
    const off = Math.min(Math.abs(h - 100), 360 - Math.abs(h - 100))
    return { name, h, c: 0.21, mid: 0.6 + 0.26 * Math.exp(-((off / 42) ** 2)) }
  }),
]

// The dabs set out on the palette. Everything else comes from mixing. Black and
// white are the two ends of grey, so looks and cards know them as Grey.
export const PAINTS = ['White', 'Black', 'Grey', 'Sand', 'Camel', 'Cocoa', 'Olive', 'Green', 'Teal', 'Azure', 'Cobalt', 'Violet', 'Pink', 'Red', 'Orange', 'Yellow']
/** A dab as a color and a shade; the shade is null where any will do. */
export const pot = (name) => (name === 'Black' ? ['Grey', 100] : name === 'White' ? ['Grey', 1] : [name, null])
/** The dab that a color came from. */
export const potOf = (color, shade) => (color === 'Grey' && shade >= 90 ? 'Black' : color === 'Grey' && shade <= 8 ? 'White' : color)

// A color is a name from the list, or a mix written as "mix:hue,chroma,mid".
const MIX = /^mix:(\d+(?:\.\d+)?),(0?\.\d+|0),(0?\.\d+)$/
export function swatch(color) {
  const m = MIX.exec(color)
  if (m) return { h: +m[1] % 360, c: Math.min(0.25, +m[2]), mid: Math.min(0.9, Math.max(0.3, +m[3])) }
  return SWATCHES.find((s) => s.name === color) ?? SWATCHES[0]
}
export const isColor = (color) => typeof color === 'string' && (MIX.test(color) || SWATCHES.some((s) => s.name === color))

const flat = ({ h, c, mid }) => [mid, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]

/** Mixes paints, given as [color, shade], in equal parts or by weight: { color, shade }. */
export function blend(paints, weights = paints.map(() => 1)) {
  const total = weights.reduce((a, b) => a + b, 0)
  const lights = paints.map(([name, shade]) => linear(name, shade ?? 50).map((v) => Math.min(1, Math.max(0.012, v))))
  // Paint takes light away, so blue and yellow make green. A little of the
  // plain average keeps mixes from going muddy.
  const [r, g, b] = [0, 1, 2].map((i) => {
    const thin = Math.exp(lights.reduce((t, l, k) => t + Math.log(l[i]) * weights[k], 0) / total)
    return thin * 0.88 + (lights.reduce((t, l, k) => t + l[i] * weights[k], 0) / total) * 0.12
  })
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  // A color can be only so dark or light by itself; the shade does the rest.
  const mid = Math.min(0.88, Math.max(0.32, L))
  const shade = Math.round(L < mid ? 50 + 50 * Math.min(1, (mid - L) / (mid - 0.2)) : 50 - 50 * Math.min(1, (L - mid) / (0.975 - mid)))
  const h = (Math.atan2(y, x) * 180) / Math.PI
  // Two bright paints keep more of their brightness than the sum says, but never gain any.
  const bright = paints.map(([name]) => swatch(name).c).filter((c) => c > 0.04)
  const c = Math.min(Math.max(0, ...bright), Math.hypot(x, y) * (bright.length > 1 ? 1.45 : 1.1))
  return { color: `mix:${((h + 360) % 360).toFixed(1)},${c.toFixed(3)},${mid.toFixed(3)}`, shade }
}

/** What to call a color: its name, or the nearest one for a mix. */
export function colorName(color) {
  if (!MIX.test(color)) return color
  const p = flat(swatch(color))
  const off = (s) => flat(s).reduce((t, v, i) => t + ((v - p[i]) * (i ? 1 : 0.4)) ** 2, 0)
  return `${SWATCHES.reduce((best, s) => (off(s) < off(best) ? s : best)).name} mix`
}

function linearRgb(L, c, h) {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

function linear(name, shade) {
  const { h, c, mid } = swatch(name)
  const s = shade / 50 - 1
  const L = s < 0 ? mid + (0.975 - mid) * -s : mid + (0.2 - mid) * s
  const want = c * (1 - 0.8 * Math.abs(s) ** 1.6)
  // Pull chroma in until the color fits the screen.
  let lo = 0
  let hi = want
  const fits = (v) => linearRgb(L, v, h).every((x) => x > -0.0005 && x < 1.0005)
  if (fits(hi)) lo = hi
  else for (let i = 0; i < 12; i++) fits((lo + hi) / 2) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
  return linearRgb(L, lo, h)
}

/** [r, g, b] for a color at a shade from 0 (lightest) to 100 (darkest). */
export function rgb(name, shade) {
  return linear(name, shade).map((x) => {
    const v = Math.min(1, Math.max(0, x))
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
  })
}

export const css = (name, shade) => `rgb(${rgb(name, shade).join(' ')})`
