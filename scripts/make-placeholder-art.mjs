// Draws the placeholder wardrobe into public/wardrobe as transparent PNGs.
//
//   npm run art            fills in missing files only, so your own art is safe
//   npm run art -- --force redraws every placeholder, overwriting what is there
//
// The heads in public/wardrobe/avatar/<who>/head.png are finished pictures and
// are never drawn or overwritten here.
//
// Everything is drawn standing straight on one 1000 x 1800 canvas, centred on
// x = 500, then bent into the walking pose on the final 1000 x 2240 canvas.
import { mkdir, writeFile, access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public/wardrobe')
const FORCE = process.argv.includes('--force')
const W = 1000
const H = 1800
const CX = 500

/* ---------- drawing helpers ---------- */

const n = (v) => Math.round(v * 10) / 10
let uid = 0
const INK = '#5a5a5a'
const EDGE = '#8c8c8c'

// Smooth line through points; a truthy third value makes that point a corner.
function curve(pts, closed = false) {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))])
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = b[2] ? [b[0] + (c[0] - b[0]) / 3, b[1] + (c[1] - b[1]) / 3] : [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]
    const c2 = c[2] ? [c[0] - (c[0] - b[0]) / 3, c[1] - (c[1] - b[1]) / 3] : [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(c[0])} ${n(c[1])}`
  }
  return d + (closed ? 'Z' : '')
}

// Closed outline from its right half, given as [distance from centre, y, corner].
const sym = (half) =>
  curve([
    ...half.map(([x, y, k]) => [CX + x, y, k]),
    ...half.filter(([x]) => x !== 0).reverse().map(([x, y, k]) => [CX - x, y, k]),
  ], true)

// Outline of a limb along [distance, y, half width].
function limb(pts) {
  const side = (s) =>
    pts.map(([x, y, w], i) => {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [CX + x + (s * w * (b[1] - a[1])) / l, y - (s * w * (b[0] - a[0])) / l, i === 0 || i === pts.length - 1]
    })
  return curve([...side(1), ...side(-1).reverse()], true)
}

// Marks drawing that belongs to the arms, which are posed on their own.
const arms = (s) => `<!--arms-->${both(s)}<!--/arms-->`
const mirror = (s) => `<g transform="matrix(-1 0 0 1 ${W} 0)">${s}</g>`
const both = (s) => s + mirror(s)
const FOLD = '#a3a3a3'
const line = (pts, w = 5, c = FOLD, o = 0.8) => {
  const at = pts.map(([x, y, k]) => [CX + x, y, k])
  if (c !== FOLD) return `<path d="${curve(at)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
  // Folds are brush strokes: thin at the ends, full in the middle.
  if (at.length === 2) at.splice(1, 0, [(at[0][0] + at[1][0]) / 2, (at[0][1] + at[1][1]) / 2])
  const side = (d) => at.map(([x, y], i) => {
    const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const r = d * w * (i === 0 || i === at.length - 1 ? 0.12 : 0.85)
    return [x - (r * (b[1] - a[1])) / l, y + (r * (b[0] - a[0])) / l]
  })
  return `<path d="${curve([...side(1), ...side(-1).reverse()], true)}" fill="${c}" opacity="${o}"/>`
}
const lines = (list, ...a) => list.map((p) => line(p, ...a)).join('')
const dot = (x, y, r, fill, extra = '') => `<circle cx="${CX + x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`

// A piece of cloth in two flat tones, lit from the left.
// 220 grey is "exactly the chosen colour" once tinted.
function cloth(d, inside = '', fill = '#dcdcdc') {
  const id = `c${uid++}`
  const lit = fill === '#dcdcdc'
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${lit ? '#b9b9b9' : fill}"/><g clip-path="url(#${id})">${lit ? `<path d="${d}" transform="translate(-15 -5)" fill="${fill}"/>` : ''}${inside}</g><path d="${d}" fill="none" stroke="${EDGE}" stroke-width="2.6" stroke-linejoin="round"/>`
}

// Repeatable random numbers, so the art is the same on every run.
let seed = 7
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647
  return a + (seed / 2147483647) * (b - a)
}
// Colored-pencil strokes, repeated over every filled shape.
const strokes = Array.from({ length: 420 }, (_, i) => {
  const [x, y, l] = [rnd(-20, 360), rnd(-20, 360), rnd(30, 90)]
  return `<path d="M${n(x)} ${n(y)}l${n(l * 0.55)} ${n(-l)}" stroke="${i % 2 ? '#fff' : '#000'}" stroke-width="${n(rnd(1.2, 3.2))}" opacity="${n(rnd(0.5, 1) * (i % 2 ? 0.34 : 0.13) * 100) / 100}"/>`
}).join('')

const DEFS = `<defs>
<pattern id="pencil" width="340" height="340" patternUnits="userSpaceOnUse">${strokes}</pattern>
<linearGradient id="cloth"><stop offset="0" stop-color="#ececec"/><stop offset=".3" stop-color="#e0e0e0"/><stop offset=".68" stop-color="#d4d4d4"/><stop offset="1" stop-color="#a8a8a8"/></linearGradient>
<linearGradient id="inner" x2="0" y2="1"><stop offset="0" stop-color="#777"/><stop offset="1" stop-color="#959595"/></linearGradient>
<linearGradient id="base"><stop offset="0" stop-color="#efefed"/><stop offset="1" stop-color="#d2d1ce"/></linearGradient>
</defs>`

/* ---------- the figure ---------- */

const ARM = [[118, 440, 31], [152, 555, 27], [180, 665, 24], [208, 775, 22], [231, 880, 16]]
// Point a share of the way down the arm, with a chosen half width.
function armAt(t) {
  const f = t * (ARM.length - 1)
  const i = Math.min(ARM.length - 2, Math.floor(f))
  const k = f - i
  return [0, 1].map((j) => ARM[i][j] + (ARM[i + 1][j] - ARM[i][j]) * k)
}

// One leg, down the outside and back up the inside: thigh, knee, calf, ankle.
// The tights use the same points, and trousers are cut to cover them.
const LEG_OUT = [[126, 880], [125, 965], [108, 1100], [88, 1235], [93, 1330], [92, 1395], [76, 1505], [67, 1572]]
const LEG_IN = [[41, 1572], [37, 1505], [26, 1395], [27, 1330], [40, 1235], [25, 1100], [9, 975]]
// The foot goes on from the leg: ankle, instep, toes and back up.
const FOOT = [[68, 1594], [66, 1620], [71, 1654], [79, 1688], [77, 1707], [67, 1717], [54, 1717], [42, 1709], [38, 1688], [42, 1654], [43, 1620], [40, 1594]]
const LIMB = [...LEG_OUT, ...FOOT, ...LEG_IN]

// bare: the base layer without straps, for under strapless clothes.
function body([skin, mid, edge], bare = false) {
  const at = (pts) => pts.map(([x, y, k]) => [CX + x, y, k])
  const arm = curve(at([
    [70, 408], [106, 412], [133, 432], [149, 480], [164, 540], [181, 612], [200, 672], [217, 740], [232, 806], [243, 866],
    [253, 890], [260, 925], [261, 960], [255, 992], [246, 1016], [240, 1012], [236, 985], [230, 948],
    [225, 962], [217, 968], [212, 954], [214, 918], [219, 890], [222, 868],
    [206, 812], [186, 744], [166, 684], [148, 620], [130, 556], [112, 500], [92, 456],
  ]), true)
  const torso = sym([
    [0, 300], [29, 300, 1], [28, 350], [33, 384], [52, 400], [104, 413], [120, 440], [114, 500], [109, 552], [90, 622], [78, 690], [90, 745], [113, 810],
    ...LIMB, [0, 912, 1],
  ])
  const base = sym([
    ...(bare ? [[0, 542], [60, 522], [114, 526, 1]] : [[0, 512], [44, 500], [66, 455], [72, 399, 1], [90, 403, 1], [97, 460], [115, 508]]), [109, 552], [90, 622], [78, 690],
    [90, 745], [113, 810], [126, 880], [126, 926, 1], [64, 944], [6, 952, 1], [0, 916, 1],
  ])
  // Two flat tones, like the clothes.
  const flat = (d, fill, shade, inside = '', dx = -13) => {
    const id = `s${uid++}`
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${shade}" stroke="${edge}" stroke-width="2.4"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} -3)" fill="${fill}"/>${inside}</g>`
  }
  return (
    arms(flat(arm, skin, mid, lines([[[240, 958], [244, 1000]], [[250, 954], [253, 988]]], 2.4, edge, 0.5), -7)) +
    flat(torso, skin, mid,
      // The shadow under the chin, and down the inside of the lit leg.
      `<path d="${curve(at([[-40, 290, 1], [40, 290, 1], [40, 392, 1], [14, 376], [-12, 352], [-40, 344, 1]]), true)}" fill="${mid}"/>` +
      `<path d="${curve(at([...LEG_IN.map(([x, y]) => [-x, y]), [-20, 965], [-40, 1100], [-54, 1235], [-42, 1330], [-42, 1395], [-50, 1505], [-52, 1572], [-50, 1620], [-49, 1688], [-52, 1712]]), true)}" fill="${mid}"/>` +
      both(lines([[[50, 1701], [51, 1713]], [[58, 1702], [59, 1715]], [[66, 1700], [67, 1712]]], 2.4, edge, 0.5) + line([[60, 1590], [66, 1596], [64, 1604]], 2.4, edge, 0.35)) +
      both(line([[20, 412], [48, 418], [88, 412]], 3, edge, 0.4) + line([[50, 1240], [60, 1250], [74, 1243]], 3, edge, 0.4))) +
    `<path d="${base}" fill="#e9e7e3" stroke="#bdbab4" stroke-width="2.4"/>` + both(line([[42, 604], [62, 611]], 3, '#bdbab4'))
  )
}

// Skin for each character: light, shadow, line. Matched to the heads.
const PEOPLE = {
  copper: ['#efbfa4', '#d9957a', '#7a3f2c'],
  fringe: ['#f1d1c0', '#dfa993', '#7a3f2c'],
  bun: ['#c8805c', '#9c5638', '#3f1d10'],
  silver: ['#f4ab73', '#d98158', '#7a3a1e'],
  raven: ['#f1ab7b', '#d5865a', '#7a3a1e'],
}

/* ---------- garment parts ---------- */

// A pair of sleeves: how far down the arm, half width at shoulder and cuff.
function sleeves(len, w0, w1, { cuff = 0, puff = 0, folds = true } = {}) {
  const steps = Math.max(3, Math.round(len * 6))
  const pts = [[96, 418, w0 * 0.6]]
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const [x, y] = armAt(0.04 + t * (len - 0.04))
    pts.push([x, y, w0 + (w1 - w0) * t + Math.sin(t * Math.PI) * puff])
  }
  const [ex, ey] = armAt(len)
  const [bx, by] = armAt(Math.max(0, len - 0.06))
  let inside = ''
  if (folds && len > 0.6) {
    const [mx, my] = armAt(0.5)
    inside += lines([[[mx - w1, my - 14], [mx, my - 2], [mx + 8, my - 6]], [[mx + w1 * 1.1, my + 14], [mx + 4, my + 18], [mx - 10, my + 30]], [[mx - w1, my + 40], [mx - 2, my + 44]]])
  }
  let s = cloth(limb(pts), inside)
  if (cuff) s += cloth(limb([[bx, by, w1 + cuff], [ex, ey, w1 + cuff]]))
  return arms(s)
}

// Upper body: neckline points, then ease added to the figure down to the hem.
const trunk = (neck, { sh = 130, ease = 10, waist = ease, hem, hemW, dip = 8 }) =>
  sym([
    ...neck, [sh - 9, 413, 1], [sh + 2, 450], [112 + ease, 506, 1], [110 + ease, 560], [97 + waist, 630], [87 + waist, 695],
    ...(hem > 780 ? [[108 + waist, 780]] : []), [hemW, hem, 1], [0, hem + dip],
  ])

const CREW = [[0, 420], [34, 408], [52, 386, 1]]
const SCOOP = [[0, 472], [40, 456], [62, 392, 1]]
const VEE = [[0, 520, 1], [54, 388, 1]]
const drape = lines([[[-104, 560], [-70, 580], [-44, 574]], [[104, 566], [72, 590], [50, 586]], [[-86, 690], [-52, 676], [-30, 684]], [[92, 700], [54, 690], [30, 698]]])
const rib = (y0, y1, half, step = 13) => {
  let s = ''
  for (let x = -half; x <= half; x += step) s += line([[x, y0], [x, y1]], 3, '#8f8f8f', 0.6)
  return s
}
const buttons = (ys, x = 0, r = 6) => ys.map((y) => dot(x, y, r, '#f6f3ec', 'stroke="#8d8878" stroke-width="2"')).join('')
const collar = (w = 60, drop = 470) =>
  both(cloth(curve([[CX + 2, 428, 1], [CX + 34, 372, 1], [CX + w, 388, 1], [CX + w + 14, drop - 14, 1], [CX + 40, drop, 1]], true)))
const lapels = (to, w = 78) =>
  both(cloth(curve([[CX + 30, 376, 1], [CX + 60, 380, 1], [CX + w + 12, 462, 1], [CX + w - 12, 474, 1], [CX + w + 4, 496, 1], [CX + 26, to, 1], [CX + 20, to - 60]], true)))

/* ---------- lower body parts ---------- */

const WAIST = [[0, 692], [90, 690, 1]]
const pants = ({ hip = 135, knee = [104, 30], hem = [92, 28], calf, y = 1590, rise = 924 }) =>
  sym([...WAIST, [112, 775], [hip, 860], [(hip + knee[0]) / 2 + 6, 1040], [knee[0], 1240], ...(calf ? [[calf, 1340]] : []), [hem[0], y, 1], [hem[1], y, 1], [knee[1], 1240], [4, 1020], [3, rise + 8, 1], [0, rise, 1]])
const band = (h = 32, x = 92, fill) => cloth(sym([[0, 690], [x - 2, 688, 1], [x + 7, 688 + h, 1], [0, 692 + h]]), '', fill)
const fly = line([[3, 725], [3, 860], [-12, 896]], 4) + both(line([[8, 936], [40, 912], [84, 902]], 5) + line([[60, 1236], [84, 1226], [98, 1230]], 4))
const skirt = (hemW, hemY, { hip = 133, mid = [], dip = 14 } = {}) =>
  sym([...WAIST, [112, 772], [hip, 860], ...mid, [hemW, hemY, 1], [hemW * 0.5, hemY + dip], [0, hemY + dip + 4]])
const pleats = (count, y0, y1, w0, w1, w = 5) => {
  let s = ''
  for (let i = 0; i <= count; i++) {
    const k = (i / count) * 2 - 1
    s += line([[k * w0, y0], [k * (w0 * 0.6 + w1 * 0.4), (y0 + y1) / 2 - 40], [k * w1, y1 + 20]], w, '#8c8c8c', 0.75)
    s += line([[k * w0 + 6, y0 + 20], [k * (w0 * 0.6 + w1 * 0.4) + 9, (y0 + y1) / 2 - 40], [k * w1 + 14, y1 + 20]], 7, '#f4f4f4', 0.55)
  }
  return s
}
const dressTop = (neck, sh, mid, hemW, hemY, waist = 6, dip = 14) =>
  sym([...neck, [sh, sh < 90 ? 398 : 411, 1], [sh < 110 ? 98 : sh + 2, 455], [118, 508, 1], [114, 555], [99 + waist, 625], [87 + waist, 695], ...mid, [hemW, hemY, 1], [hemW * 0.5, hemY + dip], [0, hemY + dip + 4]])
const strap = (x0, x1, y1, w = 9) => both(line([[x0, 402], [x1, y1]], w + 3, EDGE, 1) + line([[x0, 402], [x1, y1]], w, '#dcdcdc', 1))

/* ---------- shoes ---------- */

// Shoes are cut to the foot. SHOE_FIT: the edges of the leg and foot at a height.
const SHOE_FIT = (y) => {
  const at = (list) => { const i = Math.max(1, list.findIndex(([, b]) => b >= y)); const [[a, p], [b, q]] = [list[i - 1], list[i]]; return a + ((b - a) * (y - p)) / (q - p) }
  return [at([...FOOT.slice(6), ...LEG_IN].reverse()), at([...LEG_OUT, ...FOOT.slice(0, 6)])]
}
// A closed toe. top: how far up the sides go; throat: where the opening ends
// over the toes; ease: room around the foot; tip: the lowest point; point: a pointed toe.
function vamp({ top = 1640, throat = 1684, ease = 3, tip = 1728, point = false, high = 0 }, inside = '') {
  const [i, o] = SHOE_FIT(top)
  return shape([
    [o + ease - 1, top, 1], [SHOE_FIT(1660)[1] + ease, 1660], [SHOE_FIT(1688)[1] + ease, 1688],
    ...(point ? [[73, 1712], [60, tip, 1], [45, 1712]] : [[78 + ease, tip - 16], [69 + ease * 0.5, tip - 3], [59, tip], [50 - ease * 0.5, tip - 3], [40 - ease, tip - 16]]),
    [SHOE_FIT(1688)[0] - ease, 1688], [SHOE_FIT(1660)[0] - ease, 1660], [i - ease + 1, top, 1],
    ...(high ? [[60, top - high]] : [[i + 5, top + (throat - top) * 0.45], [50, throat - 5], [59, throat], [67, throat - 5], [o - 5, top + (throat - top) * 0.45]]),
  ], inside)
}
// A strap round the leg or foot, from edge to edge.
const wrap = (y, tall, { ease = 2, dip = 6, tilt = 0 } = {}) => {
  const [i, o] = SHOE_FIT(y)
  return shape([[i - ease, y - tilt, 1], [(i + o) / 2, y + dip], [o + ease, y + tilt, 1], [o + ease, y + tall + tilt, 1], [(i + o) / 2, y + tall + dip], [i - ease, y + tall - tilt, 1]])
}
// A boot with room around the leg: [ease, height] from the top down.
function boot(top, eases, tip, inside, point = false) {
  const [i, o] = SHOE_FIT(top)
  const toe = point ? [[74, 1712], [60, tip, 1], [44, 1712]] : [[81, tip - 14], [70, tip - 3], [59, tip], [48, tip - 3], [37, tip - 14]]
  return shape([[o + eases[0][0], top, 1], ...eases.slice(1).map(([e, y]) => [SHOE_FIT(y)[1] + e, y]), ...toe, ...eases.slice(1).reverse().map(([e, y]) => [SHOE_FIT(y)[0] - e, y]), [i - eases[0][0], top, 1], [(i + o) / 2, top + 9]], inside)
}
// The heel, just showing past the outside of the foot.
const heel = (w, y0 = 1650, y1 = 1716) => `<path d="${curve(at([[68, y0, 1], [77, y0 + 4, 1], [82 + w, y0 + 26], [83 + w, y1, 1], [83 - (w > 4 ? 6 : 1), y1, 1], [76, y0 + 34]]), true)}" fill="#a2a2a2" stroke="#6e6e6e" stroke-width="3" stroke-linejoin="round"/>`
// A sole that follows the toe: how far out, where it starts, where it ends, how thick.
const crescent = (w, y0, y1, h) => at([[59 - w + 2, y0, 1], [59 - w, (y0 + y1) / 2 + 2], [59 - w * 0.72, y1 - 4], [59 - w * 0.3, y1], [59 + w * 0.3, y1], [59 + w * 0.72, y1 - 4], [59 + w, (y0 + y1) / 2 + 2], [59 + w - 2, y0, 1], [59 + w * 0.7, y1 - h - 5], [59 + w * 0.3, y1 - h], [59 - w * 0.3, y1 - h], [59 - w * 0.7, y1 - h - 5]])
// A thin sole: a dark edge along the toe.
const rim = (y) => both(line([[37, y - 15], [44, y - 5], [59, y], [74, y - 5], [82, y - 15]], 6, '#2a2827', 1))
const under = (w, y0, y1, h, fill) => both(`<path d="${curve(crescent(w, y0, y1, h), true)}" fill="${fill}" stroke="#77736b" stroke-width="2.5" stroke-linejoin="round"/>`)

/* ---------- every item: main is tinted, detail is not, back sits behind ---------- */

const ITEMS = {
  'boxy-tee': () => ({ main: sleeves(0.36, 45, 47, { folds: false }) + cloth(trunk(CREW, { sh: 136, ease: 14, waist: 34, hem: 800, hemW: 132 }), drape) + line([[-46, 402], [-30, 420], [0, 430], [30, 420], [46, 402]], 4) }),
  'baby-tee': () => ({ main: sleeves(0.2, 38, 38, { folds: false }) + cloth(trunk(CREW, { ease: 5, hem: 722, hemW: 98 }), drape) + line([[-46, 402], [-30, 420], [0, 430], [30, 420], [46, 402]], 4) }),
  'button-shirt': () => ({
    main: sleeves(0.97, 42, 26, { cuff: 5 }) + cloth(trunk([[0, 426, 1], [46, 384, 1]], { sh: 138, ease: 15, waist: 30, hem: 850, hemW: 136, dip: 26 }), drape + line([[-13, 430], [-13, 880]], 4) + line([[13, 430], [13, 880]], 4) + line([[44, 532], [92, 532], [92, 582], [68, 594], [44, 582], [44, 532]], 4)) + collar(),
    detail: buttons([480, 548, 616, 684, 752, 820]),
  }),
  'wrap-blouse': () => ({
    main: sleeves(0.94, 41, 29, { puff: 5, cuff: 3 }) + cloth(trunk(VEE, { sh: 126, ease: 8, waist: 8, hem: 778, hemW: 122 }), drape + lines([[[54, 392], [10, 510], [-60, 640], [-94, 690]], [[-20, 560], [-60, 640]], [[90, 600], [10, 650], [-80, 692]], [[96, 650], [10, 680], [-80, 698]]], 5)) + cloth(curve([[592, 690, 1], [612, 700], [636, 780], [618, 790], [600, 716]], true)),
  }),
  'crew-sweater': () => ({ main: sleeves(0.98, 50, 38, { puff: 6, cuff: -4 }) + cloth(trunk(CREW, { sh: 142, ease: 22, waist: 44, hem: 812, hemW: 128 }), drape + rib(780, 830, 150)) + line([[-140, 776], [0, 784], [140, 776]], 4) + cloth(sym([[0, 412], [32, 400], [46, 380, 1], [62, 388, 1], [44, 420], [0, 440]]), rib(376, 450, 60, 11)) }),
  turtleneck: () => ({ main: sleeves(0.98, 36, 23) + cloth(trunk([[0, 396], [48, 386, 1]], { ease: 5, hem: 800, hemW: 118 }), drape) + cloth(sym([[0, 322], [40, 318, 1], [44, 360], [52, 396, 1], [0, 408]]), rib(310, 412, 52, 10) + line([[-46, 360], [0, 368], [46, 360]], 4)) }),
  'ribbed-tank': () => ({ main: cloth(sym([...SCOOP, [92, 400, 1], [94, 460], [117, 514, 1], [112, 560], [99, 625], [90, 695], [108, 762, 1], [0, 770]]), rib(390, 790, 130, 14)) + line([[-108, 748], [0, 756], [108, 748]], 4) }),
  'silk-cami': () => ({ main: strap(70, 74, 480) + cloth(sym([[0, 516], [40, 492], [74, 466, 1], [98, 496], [118, 518, 1], [114, 565], [104, 630], [98, 695], [124, 790, 1], [0, 802]]), drape + lines([[[-40, 510], [0, 540], [40, 510]], [[-52, 520], [0, 566], [56, 520]]], 4)) }),

  'straight-jeans': () => ({ main: cloth(pants({ hip: 131, knee: [103, 23], hem: [97, 20], y: 1610 }), fly + both(line([[94, 740], [74, 776], [104, 790]], 4))) + band(), detail: both(lines([[[90, 742], [70, 780], [108, 794]], [[91, 1596], [26, 1596]]], 3, '#c08a45', 1)) + dot(0, 708, 7, '#c9a05a', 'stroke="#7d5c26" stroke-width="2"') }),
  'wide-jeans': () => ({ main: cloth(pants({ hip: 139, knee: [138, 12], hem: [166, 8], y: 1668 }), fly + both(lines([[[94, 740], [74, 776], [106, 790]], [[70, 1250], [84, 1450], [80, 1670]], [[118, 1300], [130, 1500], [134, 1670]]], 4))) + band(), detail: both(lines([[[90, 742], [70, 780], [110, 794]], [[158, 1652], [14, 1652]]], 3, '#c08a45', 1)) + dot(0, 708, 7, '#c9a05a', 'stroke="#7d5c26" stroke-width="2"') }),
  'pleated-trousers': () => ({ main: cloth(pants({ hip: 143, knee: [128, 16], hem: [120, 14], y: 1640 }), line([[3, 725], [3, 880]], 4) + both(lines([[[48, 724], [62, 900], [70, 1240], [68, 1640]], [[72, 724], [84, 800]], [[8, 940], [50, 910]]], 5))) + band(38) }),
  'slim-pants': () => ({ main: cloth(pants({ hip: 130, knee: [99, 24], calf: 102, hem: [84, 30], y: 1530 }), fly) + band(30) }),
  'mini-skirt': () => ({ main: cloth(skirt(148, 976, { hip: 131 }), drape + lines([[[-58, 724], [-70, 1000]], [[58, 724], [70, 1000]]], 4)) + band(34) }),
  'pleated-midi': () => ({ main: cloth(skirt(226, 1370, { hip: 138, mid: [[180, 1090]] }), pleats(12, 720, 1370, 92, 222)) + band(30) }),
  'slip-skirt': () => ({ main: cloth(skirt(146, 1420, { hip: 134, mid: [[140, 1100]] }), lines([[[-60, 800], [-10, 1000], [60, 1180], [70, 1430]], [[70, 820], [90, 1100], [20, 1440]], [[-100, 1000], [-70, 1240], [-84, 1440]]], 6)) + band(16) }),
  'tailored-shorts': () => ({ main: cloth(sym([...WAIST, [110, 772], [132, 860], [141, 984, 1], [72, 1000], [5, 1002, 1], [3, 936, 1], [0, 928, 1]]), line([[3, 725], [3, 890]], 4) + both(lines([[[48, 724], [60, 850], [66, 970]], [[8, 940], [44, 916]], [[96, 742], [112, 800], [122, 826]]], 4) + line([[146, 962], [72, 978], [2, 980]], 4))) + band(36) }),

  'shift-mini': () => ({ main: cloth(dressTop(CREW, 124, [[116, 780], [142, 880]], 152, 1010, 14), drape + both(line([[68, 1030], [58, 890]], 5))) + line([[-46, 402], [-30, 420], [0, 430], [30, 420], [46, 402]], 4) }),
  'skater-dress': () => ({ main: sleeves(0.2, 38, 40, { folds: false }) + cloth(dressTop(SCOOP, 128, [[130, 790], [176, 900]], 216, 1080, 2), drape + pleats(8, 706, 1080, 86, 210)) + line([[-90, 698], [0, 706], [90, 698]], 5) }),
  'slip-midi': () => ({ main: strap(70, 74, 480) + cloth(sym([[0, 520], [40, 494], [74, 466, 1], [98, 496], [118, 518, 1], [114, 565], [101, 630], [94, 695], [114, 780], [136, 870], [142, 1100], [158, 1360, 1], [0, 1376]]), drape + lines([[[-44, 512], [0, 545], [44, 512]], [[-60, 800], [-10, 1000], [60, 1180], [76, 1380]], [[70, 820], [92, 1100], [30, 1390]], [[-104, 1000], [-76, 1200], [-92, 1390]]], 5)) }),
  'shirt-dress': () => ({
    main: sleeves(0.62, 43, 34, { cuff: 6 }) + cloth(trunk([[0, 426, 1], [46, 384, 1]], { sh: 138, ease: 14, waist: 6, hem: 1230, hemW: 188, dip: 12 }), drape + pleats(5, 716, 1230, 80, 160, 4) + line([[-13, 430], [-13, 1260]], 4) + line([[13, 430], [13, 1260]], 4)) + collar() + cloth(sym([[0, 684], [94, 680, 1], [95, 710, 1], [0, 716]])),
    detail: buttons([480, 548, 616, 790, 870, 950, 1030, 1110]) + `<rect x="482" y="678" width="36" height="42" rx="7" fill="none" stroke="#e9e3d3" stroke-width="8"/>`,
  }),
  'column-maxi': () => ({ main: cloth(dressTop([[0, 402], [44, 384, 1]], 76, [[112, 780], [134, 870], [130, 1150]], 146, 1630, 4), drape + lines([[[-40, 860], [-56, 1200], [-50, 1640]], [[56, 860], [66, 1200], [60, 1640]], [[108, 1300], [112, 1640]]], 5)) + cloth(sym([[0, 366], [38, 362, 1], [50, 392, 1], [0, 410]])) }),
  'tiered-maxi': () => ({
    main: sleeves(0.34, 48, 42, { puff: 16, folds: false }) + cloth(dressTop([[0, 480, 1], [70, 466, 1], [74, 394, 1]], 124, [[132, 790], [152, 900], [190, 1180]], 252, 1610, 2),
      drape + pleats(9, 706, 930, 86, 150, 4) + pleats(12, 960, 1240, 150, 196, 4) + pleats(14, 1270, 1610, 196, 244, 4) + lines([[[-200, 940], [0, 958], [200, 940]], [[-240, 1250], [0, 1272], [240, 1250]]], 8, '#7d7d7d', 0.9)) + line([[-90, 698], [0, 706], [90, 698]], 5),
  }),

  'crop-jacket': () => ({
    main: sleeves(0.95, 50, 36, { cuff: 3 }) + both(cloth(curve([[CX + 50, 386, 1], [CX + 146, 414, 1], [CX + 150, 456], [CX + 136, 520, 1], [CX + 128, 600], [CX + 122, 744, 1], [CX + 34, 752, 1], [CX + 36, 520]], true), lines([[[34, 716], [130, 708]], [[60, 510], [118, 506]], [[88, 512], [84, 712]]], 4))) + collar(74, 486),
    back: cloth(sym([[0, 384], [52, 384, 1], [130, 420], [128, 600], [118, 736, 1], [0, 736]]), '', 'url(#inner)'),
    detail: both(buttons([560, 620, 680], 46, 6) + buttons([530], 88, 6)),
  }),
  bomber: () => ({
    main: sleeves(0.97, 54, 36, { puff: 10, cuff: -6 }) + both(cloth(curve([[CX + 48, 386, 1], [CX + 148, 414, 1], [CX + 156, 460], [CX + 144, 524, 1], [CX + 152, 640], [CX + 140, 768, 1], [CX + 26, 776, 1], [CX + 30, 560]], true), lines([[[20, 734], [150, 726]], [[74, 650], [108, 690]], [[140, 560], [100, 580]]], 5))) + both(cloth(curve([[CX + 32, 368, 1], [CX + 60, 382, 1], [CX + 52, 440], [CX + 30, 486, 1], [CX + 24, 440]], true))),
    back: cloth(sym([[0, 384], [52, 384, 1], [130, 420], [134, 600], [130, 760, 1], [0, 760]]), '', 'url(#inner)'),
    detail: both(line([[29, 488], [30, 600], [27, 772]], 5, '#b9bcc0', 1)),
  }),
  blazer: () => ({
    main: sleeves(0.96, 47, 33) + both(cloth(curve([[CX + 50, 384, 1], [CX + 148, 408, 1], [CX + 146, 456], [CX + 130, 518, 1], [CX + 116, 620], [CX + 110, 695], [CX + 132, 790], [CX + 148, 890, 1], [CX + 70, 904], [CX + 16, 850], [CX + 6, 700, 1], [CX + 30, 580]], true), lines([[[70, 780], [128, 772]], [[70, 796], [130, 788]], [[88, 540], [80, 700], [84, 772]], [[62, 556], [98, 548]]], 4))) + lapels(690),
    back: cloth(sym([[0, 380], [52, 382, 1], [130, 420], [110, 690], [140, 880, 1], [0, 880]]), '', 'url(#inner)'),
    detail: dot(14, 722, 9, '#2b2b2b', 'stroke="#111" stroke-width="2"'),
  }),
  trench: () => ({
    main: sleeves(0.97, 50, 38, { cuff: 4 }) + both(cloth(curve([[CX + 50, 384, 1], [CX + 150, 410, 1], [CX + 150, 458], [CX + 136, 520, 1], [CX + 120, 620], [CX + 108, 700], [CX + 142, 820], [CX + 172, 1050], [CX + 196, 1330, 1], [CX + 60, 1344, 1], [CX + 44, 1000], [CX + 20, 720], [CX + 34, 560]], true), lines([[[70, 830], [134, 880]], [[100, 720], [126, 1000], [140, 1340]], [[34, 540], [136, 566]], [[70, 740], [84, 1340]]], 5))) + lapels(660, 92) + both(cloth(curve([[CX + 18, 686, 1], [CX + 110, 680, 1], [CX + 112, 714, 1], [CX + 20, 722, 1]], true))),
    back: cloth(sym([[0, 380], [52, 382, 1], [130, 420], [108, 700], [150, 900], [186, 1310, 1], [0, 1310]]), '', 'url(#inner)'),
    detail: both(buttons([600, 770, 850], 60, 8)),
  }),
  'wool-coat': () => ({
    main: sleeves(0.98, 54, 42) + both(cloth(curve([[CX + 50, 384, 1], [CX + 152, 412, 1], [CX + 158, 460], [CX + 146, 526, 1], [CX + 146, 700], [CX + 162, 900], [CX + 176, 1190, 1], [CX + 36, 1202, 1], [CX + 34, 700]], true), lines([[[80, 850], [148, 838]], [[80, 874], [150, 862]], [[96, 540], [100, 838]], [[110, 900], [120, 1190]]], 5))) + lapels(740, 90),
    back: cloth(sym([[0, 380], [52, 382, 1], [130, 420], [140, 700], [168, 1170, 1], [0, 1170]]), '', 'url(#inner)'),
  }),
  duster: () => ({
    main: sleeves(0.86, 54, 92) + both(cloth(curve([[CX + 46, 382, 1], [CX + 146, 410, 1], [CX + 152, 458], [CX + 142, 526, 1], [CX + 142, 700], [CX + 172, 960], [CX + 216, 1300], [CX + 250, 1590, 1], [CX + 150, 1612], [CX + 66, 1600, 1], [CX + 56, 1100], [CX + 44, 700]], true), lines([[[112, 620], [118, 900], [168, 1600]], [[140, 980], [172, 1240], [212, 1590]], [[88, 1240], [106, 1420], [120, 1600]]], 5, '#8a8a8a', 0.7))) + both(cloth(curve([[CX + 40, 374, 1], [CX + 64, 384, 1], [CX + 74, 700], [CX + 88, 1602, 1], [CX + 64, 1600, 1], [CX + 42, 700]], true))),
    back: cloth(sym([[0, 380], [52, 382, 1], [130, 420], [140, 700], [170, 960], [240, 1570, 1], [0, 1570]]), lines([[[-60, 900], [-80, 1570]], [[40, 900], [60, 1570]]], 8, '#6a6a6a'), 'url(#inner)'),
  }),
  cardigan: () => ({
    main: sleeves(0.98, 48, 36, { puff: 6, cuff: -3 }) + both(cloth(curve([[CX + 48, 386, 1], [CX + 140, 412, 1], [CX + 144, 456], [CX + 134, 518, 1], [CX + 130, 660], [CX + 138, 850, 1], [CX + 28, 860, 1], [CX + 28, 600], [CX + 40, 480]], true), lines([[[50, 392], [58, 480], [48, 600], [48, 860]], [[60, 730], [120, 724]], [[20, 818], [150, 810]]], 5) + `<g transform="translate(90 0)">${rib(824, 870, 50, 13)}</g>`)),
    back: cloth(sym([[0, 384], [50, 384, 1], [130, 420], [124, 660], [130, 840, 1], [0, 840]]), '', 'url(#inner)'),
    detail: buttons([610, 680, 750, 820], 38, 7),
  }),

  'low-sneakers': () => ({ main: both(vamp({ top: 1632, ease: 5, tip: 1726, high: 5 }, lines([[[42, 1702], [48, 1682], [59, 1677], [70, 1682], [77, 1702]], [[47, 1638], [48, 1678]], [[69, 1638], [70, 1678]]], 4))), detail: under(28, 1706, 1734, 11, '#f4f2ed') + both(lines([1642, 1654, 1666].map((y) => [[47, y], [58, y + 4], [69, y]]), 4.5, '#fbfaf6', 1)) }),
  'chunky-sneakers': () => ({ main: both(vamp({ top: 1614, ease: 8, tip: 1724, high: 6 }, lines([[[34, 1698], [44, 1670], [59, 1664], [74, 1670], [84, 1698]], [[45, 1614], [46, 1666]], [[71, 1614], [72, 1666]], [[34, 1660], [44, 1646]], [[84, 1660], [74, 1646]]], 4))), detail: under(33, 1698, 1742, 19, '#f4f2ed') + both(lines([1628, 1642, 1656].map((y) => [[45, y], [58, y + 4], [71, y]]), 5, '#fbfaf6', 1)) }),
  'ballet-flats': () => ({ main: both(vamp({ top: 1652, throat: 1688, tip: 1726 }) + tube2('M559 1693q-15 -11 -14 1q2 8 14 -1q12 9 14 1q1 -12 -14 -1', 2.5)) }),
  loafers: () => ({ main: both(vamp({ top: 1642, ease: 3.5, tip: 1725, high: -5 }, lines([[[36, 1700], [44, 1674], [59, 1668], [74, 1674], [82, 1700]]], 4)) + shape([[38, 1668, 1], [59, 1674], [79, 1668, 1], [81, 1684, 1], [59, 1690], [36, 1684, 1]])), detail: rim(1726) + both('<rect x="547" y="1675" width="24" height="10" rx="5" fill="none" stroke="#7a5a1c" stroke-width="6"/><rect x="547" y="1675" width="24" height="10" rx="5" fill="none" stroke="#e8bd55" stroke-width="3"/>') }),
  'pointed-heels': () => ({ main: both(heel(2) + vamp({ top: 1642, throat: 1690, tip: 1743, point: true })) }),
  'strappy-heels': () => ({ main: both(heel(2) + `<path d="${curve(at([[37, 1702, 1], [42, 1719], [59, 1726], [76, 1719], [81, 1702, 1], [77, 1712], [59, 1719], [42, 1712]]), true)}" fill="#9a9a9a" stroke="#6e6e6e" stroke-width="2.5"/>` + wrap(1684, 11, { dip: 5 }) + wrap(1664, 7, { dip: 7 }) + wrap(1590, 9, { dip: 5 })), detail: both(gold(68, 1596, 4)) }),

  'ankle-boots': () => ({ main: both(boot(1500, [[7, 1500], [7, 1572], [6, 1620], [5, 1660], [5, 1692]], 1724, lines([[[38, 1590], [54, 1600], [70, 1592]], [[40, 1612], [54, 1618], [66, 1612]]], 4) + `<path d="${curve(at([[66, 1494, 1], [79, 1494, 1], [76, 1560], [70, 1574, 1]]), true)}" fill="#8f8f8f"/>`)), detail: rim(1726) }),
  'knee-boots': () => ({ main: both(boot(1268, [[10, 1268], [6, 1330], [6, 1395], [6, 1505], [6, 1572], [5, 1620], [5, 1660], [5, 1692]], 1724, lines([[[38, 1580], [54, 1592], [70, 1584]], [[40, 1604], [54, 1612], [67, 1604]], [[36, 1320], [60, 1330], [88, 1318]], [[82, 1400], [70, 1540]]], 5))), detail: rim(1726) }),

  beret: () => ({ main: cloth(curve([[398, 150, 1], [376, 110], [402, 62], [480, 34], [570, 40], [632, 84], [636, 132], [604, 156, 1], [500, 124]], true), lines([[[-90, 120], [-20, 86], [80, 92], [124, 126]], [[-60, 70], [10, 56], [70, 66]]], 5)) + cloth(curve([[498, 36, 1], [502, 14], [512, 14], [510, 38, 1]], true)) }),
  'head-wrap': () => ({ main: cloth(sym([[0, 6], [66, 14], [116, 58], [124, 126], [104, 206, 1], [84, 160], [50, 132], [0, 122]]), lines([[[-108, 180], [-60, 96], [70, 24]], [[-116, 130], [-50, 60], [40, 10]], [[-84, 158], [0, 84], [104, 50]], [[-40, 128], [40, 90], [120, 96]], [[10, 122], [66, 112], [118, 146]]], 5)) + cloth(curve([[430, 116, 1], [486, 60], [560, 40], [600, 66], [540, 96], [470, 140, 1]], true), lines([[[-50, 122], [10, 76], [80, 62]]], 4)) }),
  'bucket-hat': () => ({ main: cloth(sym([[0, 38], [66, 42], [88, 66], [104, 142, 1], [0, 130]]), lines([[[-84, 70], [0, 80], [84, 70]]], 4)) + cloth(sym([[0, 122], [102, 134, 1], [146, 196], [136, 210], [70, 178], [0, 170]]), lines([[[-124, 176], [-50, 146], [0, 140], [50, 146], [124, 176]], [[-134, 192], [-50, 160], [0, 154], [50, 160], [134, 192]]], 3)) }),
  'ball-cap': () => ({ main: cloth(sym([[0, 44], [72, 60], [106, 118], [110, 164, 1], [0, 146]]), lines([[[0, 46], [0, 150]], [[-56, 56], [-68, 150]], [[56, 56], [68, 150]]], 4)) + cloth(sym([[0, 138], [84, 146, 1], [112, 176], [84, 190], [0, 178]]), lines([[[-88, 172], [0, 160], [88, 172]]], 4)) + dot(0, 44, 8, '#c8c8c8', 'stroke="#2e2e2e" stroke-width="3"') }),
  'round-glasses': () => ({ main: both(dot(38, 226, 31, 'none', 'stroke="#d8d8d8" stroke-width="8"') + line([[69, 220], [88, 216]], 7, '#c4c4c4', 1)) + line([[-8, 220], [0, 214], [8, 220]], 7, '#d8d8d8', 1), detail: both(dot(38, 226, 27, '#dfe6ea', 'opacity=".28"')) + both(line([[24, 218], [34, 208]], 4, '#fff', 0.8)) }),
  'cat-sunglasses': () => ({ main: both(`<path d="${curve([[506, 212, 1], [550, 200], [588, 188, 1], [582, 236], [550, 254], [518, 244]], true)}" fill="#d4d4d4" stroke="#8a8a8a" stroke-width="3"/>`) + line([[-8, 214], [8, 214]], 9, '#d0d0d0', 1), detail: both(`<path d="${curve([[516, 218, 1], [550, 209], [576, 201, 1], [572, 232], [549, 245], [523, 237]], true)}" fill="#1c1c1e" opacity=".92"/>` + line([[28, 220], [44, 214]], 4, '#fff', 0.5)) }),
  'canvas-tote': () => ({ main: `<g transform="translate(-50 24)"><path d="${curve([[706, 1110, 1], [722, 1010], [748, 975], [776, 1010], [796, 1110, 1]])}" fill="none" stroke="${INK}" stroke-width="19"/><path d="${curve([[706, 1110, 1], [722, 1010], [748, 975], [776, 1010], [796, 1110, 1]])}" fill="none" stroke="#cfcfcf" stroke-width="13"/>` + cloth(curve([[656, 1100, 1], [846, 1100, 1], [860, 1320, 1], [642, 1320, 1]], true), lines([[[150, 1122], [352, 1122]], [[200, 1330], [212, 1250]], [[320, 1330], [306, 1270]]], 4)) + '</g>' }),
  'shoulder-bag': () => ({ main: `<path d="M622 414Q690 640 716 720" fill="none" stroke="${INK}" stroke-width="17"/><path d="M622 414Q690 640 716 720" fill="none" stroke="#d0d0d0" stroke-width="11"/>` + cloth(curve([[644, 716, 1], [786, 716, 1], [802, 800], [778, 842], [652, 842], [630, 800]], true)) + cloth(curve([[640, 712, 1], [790, 712, 1], [786, 768], [715, 792], [644, 768]], true)), detail: dot(215, 784, 10, '#d0a85c', 'stroke="#7d5c26" stroke-width="3"') }),
  'pearl-necklace': () => ({ main: Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI; const x = -Math.cos(a) * 47; const y = 386 + Math.sin(a) * 62; return dot(x, y, 8, '#d9d9d9', 'stroke="#8a8a8a" stroke-width="2"') + dot(x - 2.5, y - 2.5, 2.6, '#fff') }).join('') }),
  pendant: () => ({ main: line([[-42, 390], [-24, 452], [0, 492], [24, 452], [42, 390]], 5, '#c9c9c9', 1) + `<path d="M500 488l17 22l-17 30l-17 -30Z" fill="#dedede" stroke="${INK}" stroke-width="3"/><path d="M500 488l17 22h-34Z" fill="#f8f8f8"/>` }),
  'neck-scarf': () => ({ main: cloth(curve([[508, 420, 1], [560, 470], [588, 580], [548, 600], [512, 500]], true), lines([[[20, 440], [54, 590]]], 4)) + cloth(curve([[498, 420, 1], [470, 480], [458, 570], [500, 584], [516, 480]], true), lines([[[4, 440], [-18, 574]]], 4)) + cloth(sym([[0, 350], [44, 340, 1], [66, 380], [54, 414], [0, 432]]), lines([[[-56, 372], [0, 392], [56, 366]], [[-54, 394], [0, 412], [50, 392]]], 5)) + cloth(curve([[484, 402], [518, 398], [526, 428], [490, 436]], true)) }),
  'slim-belt': () => ({ main: cloth(sym([[0, 688], [94, 684, 1], [97, 710, 1], [0, 716]])), detail: '<rect x="480" y="680" width="40" height="42" rx="6" fill="none" stroke="#d0a85c" stroke-width="8"/><path d="M500 701h20" stroke="#d0a85c" stroke-width="6"/>' }),
  tights: () => ({ main: `<g opacity=".86">${both(`<path d="${curve([[0, 916, 1], [60, 890], [126, 876, 1], ...LEG_OUT.slice(1), ...FOOT, ...LEG_IN, [2, 940]].map(([x, y, k]) => [CX + x, y, k]), true)}" fill="#dcdcdc" stroke="${EDGE}" stroke-width="2"/>`)}</g>` }),
}

/* ---------- the statement pieces ---------- */

const GOLD = 'stroke="#7d5c26" stroke-width="2.5"'
const gold = (x, y, r) => dot(x, y, r, '#d9ac5a', GOLD)
const at = (pts) => pts.map(([x, y, k]) => [CX + x, y, k])
const shape = (pts, inside, fill) => cloth(curve(at(pts), true), inside, fill)
// One side of something drawn for both arms: the arm that hangs.
const oneArm = (s) => `<!--arms-->${s}<!--/arms-->`
const otherSleeve = (s) => `<!--arms-->${s.slice(s.indexOf('<g transform="matrix(-1 '))}`
// A round necklace line: half width, top and how far it drops.
const loop = (w, top, drop, count) => Array.from({ length: count }, (_, i) => {
  const a = (i / (count - 1)) * Math.PI
  return [-Math.cos(a) * w, top + Math.sin(a) ** 0.9 * drop, (Math.atan2(Math.cos(a) * drop, Math.sin(a) * w) * 180) / Math.PI]
})
// Chain links along a line, every other one seen from its edge.
const chain = (pts, long, high, w) => pts.map(([x, y, turn], i) => {
  const box = `<ellipse cx="${n(CX + x)}" cy="${n(y)}" rx="${i % 2 ? long * 0.92 : long}" ry="${i % 2 ? high * 0.45 : high}" transform="rotate(${n(turn)} ${n(CX + x)} ${n(y)})" fill="none"`
  return `${box} stroke="#6f6f6f" stroke-width="${w + 3}"/>${box} stroke="${i % 2 ? '#c4c4c4' : '#e6e6e6'}" stroke-width="${w}"/>`
}).join('')
const straight = (x0, y0, x1, y1, count) => Array.from({ length: count }, (_, i) => {
  const t = i / (count - 1)
  return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI]
})
const gem = (x, y, r) => `<path d="M${CX + x} ${y - r}l${r * 0.8} ${r}l${-r * 0.8} ${r}l${-r * 0.8} ${-r}Z" fill="#d6d6d6" stroke="${INK}" stroke-width="2"/><path d="M${CX + x} ${y - r}l${r * 0.8} ${r}h${-r * 1.6}Z" fill="#fafafa"/>`
const tube2 = (d, w, fill = '#d4d4d4') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round"/>`
// Fur: a soft bumpy edge around a shape, and tufts inside it.
const fur = (d) => `<path d="${d}" fill="none" stroke="${EDGE}" stroke-width="25" stroke-linecap="round" stroke-dasharray="1 17"/><path d="${d}" fill="#dcdcdc" stroke="#d2d2d2" stroke-width="20" stroke-linecap="round" stroke-dasharray="1 17"/>`
const tufts = (d, x0, x1, y0, y1) => {
  const id = `f${uid++}`
  let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`
  for (let y = y0, r = 0; y < y1; y += 30, r++) for (let x = x0 + (r % 2) * 16; x < x1; x += 32) s += line([[x, y], [x + 7, y + 12], [x + 3, y + 26]], 4, r % 3 ? '#a9a9a9' : '#f4f4f4', 0.8)
  return s + '</g>'
}
const FOREARM = [[151, 634], [164, 684], [184, 744], [204, 812], [220, 868], [217, 890], [210, 918], [208, 955], [217, 971], [228, 964], [230, 956], [234, 986], [239, 1015], [247, 1019], [258, 993], [264, 960], [263, 925], [256, 889], [246, 865], [235, 805], [220, 739], [203, 671], [190, 625, 1]]

Object.assign(ITEMS, {
  'corset-top': () => ({
    main: shape([[0, 516, 1], [38, 478], [76, 482], [120, 516, 1], [114, 560], [97, 632], [86, 690], [104, 752, 1], [46, 776], [0, 812, 1], [-46, 776], [-104, 752, 1], [-86, 690], [-97, 632], [-114, 560], [-120, 516, 1], [-76, 482], [-38, 478]],
      both(lines([[[34, 486], [42, 580], [26, 690], [38, 790]], [[76, 490], [80, 580], [58, 690], [76, 780]], [[106, 520], [98, 600], [78, 690], [98, 770]]], 4)) + lines([[[-112, 560], [-60, 586], [0, 570], [60, 586], [112, 560]]], 3)),
    detail: line([[0, 524], [0, 800]], 5, '#8f7440', 1) + [548, 592, 636, 680, 724, 768].map((y) => gold(0, y, 6)).join(''),
  }),
  'drape-top': () => ({
    main: otherSleeve(sleeves(0.97, 46, 30, { puff: 8 })) + shape([[-52, 392, 1], [6, 452], [70, 490], [122, 512, 1], [114, 565], [98, 632], [90, 695], [118, 788, 1], [0, 802], [-118, 788, 1], [-92, 695], [-100, 630], [-116, 560], [-122, 506, 1], [-136, 450], [-126, 412, 1]],
      lines([[[-74, 404], [0, 520], [100, 600]], [[-96, 414], [-30, 560], [92, 680]], [[-114, 440], [-60, 620], [70, 760]], [[-54, 420], [30, 500], [112, 548]], [[-104, 640], [-70, 720], [0, 790]]], 7)),
  }),
  'cargo-pants': () => ({
    main: cloth(pants({ hip: 141, knee: [140, 10], hem: [140, 10], y: 1660 }), fly + both(lines([[[60, 1260], [84, 1440], [76, 1650]], [[120, 1290], [128, 1480], [118, 1650]], [[20, 1560], [70, 1590], [130, 1570]], [[26, 1610], [80, 1630], [136, 1606]]], 6))) + band(34) +
      both(shape([[84, 1010, 1], [150, 1000, 1], [156, 1156, 1], [88, 1164, 1]], lines([[[118, 1050], [120, 1160]]], 4)) + shape([[80, 1000, 1], [153, 990, 1], [155, 1034, 1], [84, 1046, 1]])),
    detail: both(gold(120, 1024, 7)) + gold(0, 708, 7),
  }),
  'bubble-skirt': () => ({
    main: cloth(sym([...WAIST, [134, 742], [196, 830], [212, 930], [186, 1016], [128, 1050], [96, 1040, 1], [50, 1054], [0, 1050]]),
      lines([[-80, -196], [-54, -130], [-28, -66], [0, 4], [28, 66], [54, 130], [80, 196]].flatMap(([a, b]) => [[[a, 716], [b * 0.92, 830], [b, 930], [b * 0.62, 1046]], [[a + 8, 720], [b * 0.8 + 6, 800]], [[b * 0.62 + 12, 1046], [b * 0.86, 990]]]), 6)) + band(30),
  }),
  'slit-gown': () => ({
    main: shape([[-34, 372, 1], [0, 380], [34, 372, 1], [62, 440], [112, 508, 1], [113, 560], [100, 630], [90, 695], [114, 780], [136, 870], [136, 950], [112, 1000, 1], [52, 1070], [6, 1230], [-28, 1450], [-46, 1690, 1], [-110, 1706], [-196, 1690, 1], [-160, 1400], [-140, 1120], [-136, 870], [-114, 780], [-90, 695], [-100, 630], [-113, 560], [-112, 508, 1], [-62, 440]],
      drape + lines([[[126, 950], [40, 1000], [-70, 1120]], [[104, 1000], [0, 1130], [-60, 1400], [-80, 1690]], [[-20, 900], [-90, 1100], [-120, 1400], [-140, 1690]], [[92, 720], [20, 790], [-90, 840]], [[104, 760], [30, 850], [-100, 920]]], 6)) +
      shape([[-36, 360, 1], [0, 368], [36, 360, 1], [40, 388, 1], [0, 400], [-40, 388, 1]]),
    detail: both(gold(29, 380, 6)),
  }),
  'balloon-mini': () => ({
    main: shape([[0, 500], [44, 476], [84, 480], [121, 514, 1], [115, 560], [102, 630], [92, 690, 1], [150, 742], [206, 830], [214, 930], [178, 1010], [120, 1034], [92, 1022, 1], [44, 1040], [0, 1032], [-44, 1040], [-92, 1022, 1], [-120, 1034], [-178, 1010], [-214, 930], [-206, 830], [-150, 742], [-92, 690, 1], [-102, 630], [-115, 560], [-121, 514, 1], [-84, 480], [-44, 476]],
      drape + lines([[-80, -198], [-52, -130], [-26, -64], [2, 4], [26, 66], [52, 132], [80, 198]].map(([a, b]) => [[a, 702], [b * 0.9, 820], [b, 920], [b * 0.6, 1034]]), 7) + line([[-94, 692], [0, 702], [94, 692]], 6)) +
      shape([[-10, 500], [-74, 452], [-86, 500], [-70, 552], [-8, 524]], lines([[[-14, 510], [-70, 494]]], 4)) + shape([[10, 500], [74, 452], [86, 500], [70, 552], [8, 524]], lines([[[14, 510], [70, 494]]], 4)) + shape([[-14, 492], [14, 490], [16, 532], [-15, 533]]),
  }),
  'power-blazer': () => ({
    main: sleeves(0.97, 60, 34) + both(cloth(curve(at([[48, 380, 1], [120, 388], [178, 402, 1], [176, 450], [136, 524, 1], [112, 620], [96, 695], [130, 780], [166, 920, 1], [70, 936], [-8, 926, 1], [-10, 700, 1], [26, 580]]), true), lines([[[74, 790], [138, 780]], [[74, 808], [142, 798]], [[96, 540], [80, 690], [92, 780]], [[122, 400], [130, 470]]], 5))) + lapels(676, 104),
    back: cloth(sym([[0, 380], [52, 382, 1], [140, 420], [104, 690], [150, 900, 1], [0, 900]]), '', 'url(#inner)'),
    detail: [708, 762, 816].map((y) => gold(-34, y, 9) + gold(44, y, 9)).join(''),
  }),
  cape: () => ({
    main: both(cloth(curve(at([[40, 376, 1], [84, 388], [152, 412], [222, 484], [284, 640], [308, 800], [322, 960, 1], [230, 990], [130, 996], [34, 984, 1], [30, 700], [34, 480]]), true), lines([[[90, 420], [120, 640], [130, 990]], [[140, 430], [196, 660], [228, 984]], [[180, 470], [246, 700], [286, 966]], [[60, 420], [70, 700], [76, 990]]], 8))) + both(shape([[2, 430, 1], [26, 366, 1], [64, 378, 1], [84, 452, 1], [44, 486, 1]])),
    back: cloth(sym([[0, 376], [60, 384, 1], [150, 430], [240, 700], [300, 950, 1], [0, 960]]), '', 'url(#inner)'),
    detail: gold(-24, 474, 10) + gold(24, 474, 10) + line([[-20, 480], [0, 490], [20, 480]], 5, '#c39a4c', 1),
  }),
  'faux-fur': () => ({
    main: arms(((d) => fur(d) + tufts(d, 70, 290, 430, 900))(limb([[96, 420, 34], ...[0.1, 0.3, 0.5, 0.7, 0.86, 0.95].map((t) => [...armAt(t), 47])]))) + both(((d) => fur(d) + tufts(d, 30, 140, 420, 800))(curve(at([[54, 398], [126, 420], [142, 470], [134, 560], [128, 680], [130, 790], [84, 802], [40, 796], [36, 640], [42, 500]]), true)) + fur(curve(at([[34, 374], [64, 384], [84, 440], [62, 500], [38, 520], [30, 450]]), true))),
    back: cloth(sym([[0, 384], [52, 384, 1], [130, 420], [126, 640], [126, 780, 1], [0, 780]]), '', 'url(#inner)'),
  }),

  'platform-heels': () => ({ main: both(heel(5, 1650, 1740) + `<path d="${curve(crescent(27, 1696, 1750, 30), true)}" fill="#b4b4b4" stroke="#6e6e6e" stroke-width="3" stroke-linejoin="round"/>` + vamp({ top: 1644, throat: 1684, ease: 3.5, tip: 1726 }) + wrap(1588, 12, { dip: 5 })), detail: both(gold(67, 1597, 4.5)) }),
  'slingback-heels': () => ({ main: both(heel(1.5) + [0, 1].map((k) => { const [q, e] = [k ? 1 : -1, (y) => SHOE_FIT(y)[k]]; return shape([[e(1622) + q, 1622, 1], [e(1645) + q * 2, 1645], [e(1674) + q * 2, 1674, 1], [e(1674) - q * 5, 1674, 1], [e(1645) - q * 4, 1645]]) }).join('') + vamp({ top: 1664, throat: 1693, tip: 1741, point: true })), detail: both(`<rect x="551" y="1698" width="16" height="10" rx="2" fill="#d9ac5a" ${GOLD}/>`) }),
  'lace-up-heels': () => ({ main: both(heel(1.5) + (() => { const ys = [1338, 1412, 1486, 1556, 1620]; const e = (y, k) => 500 + SHOE_FIT(y)[k] + (k ? 1 : -1); return ys.slice(0, -1).map((y, i) => [0, 1].map((k) => tube2(`M${n(e(y, k))} ${y}Q${n((e(y, 0) + e(y, 1)) / 2 + (k ? 6 : -6))} ${(y + ys[i + 1]) / 2 + 8} ${n(e(ys[i + 1], 1 - k))} ${ys[i + 1]}`, 4, '#dcdcdc')).join('')).join('') + [0, 1].map((k) => tube2(`M${n(e(1620, k))} 1620Q${n(e(1645, k))} 1645 ${n(e(1668, k))} 1672`, 4, '#dcdcdc')).join('') })() + wrap(1332, 7, { dip: 7 }) + tube2('M560 1342q-26 -22 -28 -4q3 14 28 4q25 10 28 -4q-2 -18 -28 4M558 1344l-10 32M562 1344l12 30', 4, '#dcdcdc') + vamp({ top: 1662, throat: 1692, tip: 1741, point: true })) }),
  'ball-heels': () => ({ main: both(vamp({ top: 1662, ease: 3.5, tip: 1730, high: -10 }, lines([[[38, 1694], [59, 1702], [80, 1694]]], 3))), detail: both(line([[40, 1664], [59, 1673], [76, 1664]], 4, '#d9ac5a', 1) + `<path d="M583 1694a11 11 0 0 1 -2 22q3 -11 2 -22Z" fill="#d9ac5a" ${GOLD}/>`) }),
  'thigh-boots': () => ({ main: both(heel(3) + boot(1040, [[4, 1040], [4, 1120], [5, 1235], [5, 1330], [5, 1395], [4, 1505], [4, 1572], [4, 1620], [4, 1660], [4, 1690]], 1746, lines([[[34, 1230], [60, 1246], [88, 1230]], [[36, 1262], [62, 1272], [88, 1260]], [[40, 1570], [54, 1582], [68, 1572]], [[92, 1060], [76, 1220]], [[80, 1310], [68, 1500]]], 5), true)) }),

  'top-handle-bag': () => ({
    main: tube2('M654 1088Q656 1000 700 996Q744 1000 746 1088', 12) + shape([[112, 1076, 1], [288, 1076, 1], [316, 1232, 1], [84, 1232, 1]], lines([[[112, 1170], [200, 1182], [290, 1170]]], 4)) + shape([[108, 1070, 1], [292, 1070, 1], [298, 1120, 1], [200, 1146], [102, 1120, 1]]),
    detail: `<rect x="684" y="1124" width="32" height="36" rx="4" fill="#d9ac5a" ${GOLD}/><circle cx="700" cy="1140" r="5" fill="#6b4c1c"/>` + gold(154, 1086, 7) + gold(246, 1086, 7) + [96, 304].map((x) => gold(x, 1226, 5)).join(''),
  }),
  'crescent-bag': () => ({
    main: tube2('M612 398Q640 560 640 700M612 398Q700 560 786 690', 11) + shape([[134, 690, 1], [204, 748], [292, 684, 1], [314, 760], [276, 840], [206, 868], [138, 836], [112, 760]], lines([[[136, 720], [150, 800], [206, 840]], [[290, 716], [274, 790], [230, 834]], [[170, 740], [204, 764], [246, 738]]], 5)),
    detail: gold(138, 698, 8) + gold(290, 690, 8) + line([[150, 706], [206, 754], [278, 698]], 4, '#c39a4c', 1),
  }),
  'chain-bag': () => ({
    main: shape([[124, 700, 1], [300, 700, 1], [304, 838, 1], [120, 838, 1]], lines(Array.from({ length: 13 }, (_, i) => [[90 + i * 22, 690], [90 + i * 22 - 130, 850]]).concat(Array.from({ length: 13 }, (_, i) => [[60 + i * 22, 690], [60 + i * 22 + 130, 850]])), 3, '#9a9a9a', 0.9)) + shape([[120, 694, 1], [304, 694, 1], [304, 752, 1], [212, 792], [120, 752, 1]], lines(Array.from({ length: 9 }, (_, i) => [[110 + i * 24, 690], [110 + i * 24 - 80, 796]]).concat(Array.from({ length: 9 }, (_, i) => [[100 + i * 24, 690], [100 + i * 24 + 80, 796]])), 3, '#9a9a9a', 0.9)),
    detail: chain(straight(110, 404, 130, 694, 17), 11, 7, 4).replaceAll('#6f6f6f', '#7d5c26').replaceAll('#c4c4c4', '#b98c3e').replaceAll('#e6e6e6', '#e6bd6c') + `<path d="M702 772h20v20h-20ZM707 767h20v20h-20Z" fill="none" stroke="#7d5c26" stroke-width="8"/><path d="M702 772h20v20h-20ZM707 767h20v20h-20Z" fill="none" stroke="#e0b461" stroke-width="4.5"/>`,
  }),
  'box-clutch': () => ({
    main: shape([[118, 1022, 1], [292, 1006, 1], [300, 1100, 1], [126, 1118, 1]], lines([[[122, 1064], [298, 1048]]], 4) + lines([-60, -30, 0, 30, 60].map((x) => [[208, 1058], [208 + x * 1.7, 1112]]), 4, '#f6f6f6', 0.7) + lines([-60, -30, 0, 30, 60].map((x) => [[208, 1056], [208 + x * 1.7, 1006]]), 4, '#f6f6f6', 0.7)),
    detail: gold(200, 1010, 11) + gold(220, 1008, 11) + line([[116, 1022], [124, 1118]], 5, '#c39a4c', 1) + line([[293, 1006], [301, 1100]], 5, '#c39a4c', 1),
  }),
  'bucket-bag': () => ({
    main: tube2('M662 1108Q672 1000 698 996Q730 1000 738 1108', 10) + shape([[122, 1096, 1], [160, 1112], [200, 1100], [240, 1112], [280, 1096, 1], [290, 1200], [300, 1300], [200, 1316], [100, 1300], [112, 1200]], lines([[[148, 1118], [140, 1220], [142, 1310]], [[178, 1118], [186, 1190]], [[222, 1118], [214, 1200]], [[256, 1118], [262, 1220], [256, 1310]]], 6)) + tube2('M620 1136Q700 1158 782 1136', 6) + tube2('M700 1146l-16 66M702 1146l20 58', 5),
    detail: gold(184, 1214, 7) + gold(222, 1206, 7),
  }),

  'chunky-chain': () => ({ main: chain(loop(50, 392, 92, 17), 11, 8, 5) }),
  'layered-chains': () => ({ main: chain(loop(44, 384, 52, 23), 5, 4, 2.4) + chain(loop(50, 392, 112, 31), 6, 4.5, 2.6) + chain(loop(56, 402, 196, 41), 7, 5, 3) + dot(0, 604, 15, '#e2e2e2', `stroke="${INK}" stroke-width="3"`) + dot(-4, 600, 5, '#fff') + gem(0, 520, 13) }),
  'crystal-choker': () => ({ main: shape([[-34, 356, 1], [0, 366], [34, 356, 1], [36, 372, 1], [0, 383], [-36, 372, 1]]) + [-28, -17, -6, 6, 17, 28].map((x) => gem(x, 369 - (x / 34) ** 2 * 7, 8)).join('') + [-20, 0, 20].map((x) => line([[x, 378], [x, 396 + (x ? 0 : 10)]], 2.5, '#c9c9c9', 1) + gem(x, 404 + (x ? 0 : 12), x ? 8 : 11)).join('') }),
  'bib-necklace': () => ({ main: [[96, 440, 118, 13], [78, 426, 84, 13], [60, 410, 54, 11]].map(([w, top, drop, r]) => loop(w * 0.86, top - 14, drop, Math.round((w * 2 + drop) / (r * 1.75))).map(([x, y], i) => (i % 3 === 1 ? gem(x, y, r) : dot(x, y, r * 0.72, '#dadada', `stroke="${INK}" stroke-width="2"`) + dot(x - 2.5, y - 2.5, 2.6, '#fff'))).join('')).join('') }),
  'bangle-stack': () => ({ main: oneArm([0.86, 0.9, 0.94, 0.98].map((t, i) => { const [x, y] = armAt(t); return `<g transform="rotate(${-13 + (i % 2) * 7} ${CX + x} ${y})">` + tube2(`M${CX + x - 23} ${y - 3}Q${CX + x} ${y + 9} ${CX + x + 23} ${y - 3}`, i === 1 ? 10 : 6, i % 2 ? '#dcdcdc' : '#efefef') + '</g>' }).join('')) }),
  'sculpted-cuff': () => ({ main: arms(((a, b) => cloth(limb([[...a, 25], [...armAt(0.93), 20], [...b, 23]]), line([[a[0] - 14, a[1] + 14], [b[0] - 10, b[1] - 6]], 5, '#fff', 0.9)) + dot(...armAt(0.93), 10, '#f4f4f4', `stroke="${INK}" stroke-width="3"`))(armAt(0.85), armAt(1))) }),

  'opera-gloves': () => ({ main: arms(shape(FOREARM, lines([[[160, 660], [180, 664], [200, 656]], [[178, 740], [200, 742], [214, 734]], [[176, 722], [196, 726]], [[212, 850], [230, 852], [242, 846]], [[238, 958], [242, 1004]], [[250, 954], [251, 990]]], 4))) }),
  'corset-belt': () => ({
    main: shape([[-100, 640, 1], [0, 622], [100, 640, 1], [92, 690], [106, 748, 1], [0, 790, 1], [-106, 748, 1], [-92, 690]], both(lines([[[34, 630], [30, 700], [38, 770]], [[68, 636], [62, 700], [74, 756]]], 4))),
    detail: [648, 676, 704, 732, 758].map((y) => line([[-13, y], [13, y + 14]], 4, '#efe6d2', 1) + line([[13, y], [-13, y + 14]], 4, '#efe6d2', 1)).join('') + [648, 676, 704, 732, 760].map((y) => gold(-15, y, 4.5) + gold(15, y, 4.5)).join(''),
  }),
  'chain-belt': () => ({ main: chain(Array.from({ length: 19 }, (_, i) => { const x = -108 + i * 12; return [x, 768 + 26 * (1 - (x / 112) ** 2), (-x / 112) * 26] }), 10, 8, 4.5) + chain(straight(34, 796, 40, 890, 8), 9, 7, 4) + dot(40, 908, 13, '#e2e2e2', `stroke="${INK}" stroke-width="3"`) }),
  'shield-shades': () => ({ main: `<path d="${curve(at([[-92, 204, 1], [0, 199], [92, 204, 1], [88, 226], [58, 243], [20, 240], [0, 229], [-20, 240], [-58, 243], [-88, 226]]), true)}" fill="#d8d8d8" stroke="#8a8a8a" stroke-width="3"/>`, detail: `<path d="${curve(at([[-87, 208, 1], [0, 203], [87, 208, 1], [83, 224], [57, 239], [22, 236], [0, 224], [-22, 236], [-57, 239], [-83, 224]]), true)}" fill="#1c1c1e" opacity=".9"/>` + lines([[[-62, 229], [-46, 211]], [[38, 227], [52, 211]]], 4, '#fff', 0.4) }),
  'wide-brim-hat': () => ({
    main: cloth(sym([[0, 118], [104, 122], [186, 142], [226, 172], [190, 192], [96, 178], [0, 172]]), lines([[[-200, 172], [-90, 152], [0, 148], [90, 152], [200, 172]]], 5)) + cloth(sym([[0, 22], [58, 16], [90, 46], [104, 138, 1], [0, 150]]), lines([[[-40, 22], [0, 46], [44, 22]], [[-78, 60], [-84, 110]]], 6)),
    detail: `<path d="${sym([[0, 118], [100, 104, 1], [105, 136, 1], [0, 149]])}" fill="#242222" stroke="#111" stroke-width="2.5"/>` + line([[-90, 118], [0, 130], [90, 118]], 3, '#57504c', 1),
  }),
  fishnets: () => ({ main: both((() => { const id = `c${uid++}`; const d = curve([[0, 916, 1], [60, 890], [126, 876, 1], ...LEG_OUT.slice(1), ...FOOT, ...LEG_IN, [2, 940]].map(([x, y, k]) => [CX + x, y, k]), true); let net = ''; for (let y = 700; y < 1800; y += 24) net += `M480 ${y}l170 150M480 ${y + 150}l170 -150`; return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${net}" clip-path="url(#${id})" fill="none" stroke="#d6d6d6" stroke-width="3.4"/><path d="${d}" fill="none" stroke="#c4c4c4" stroke-width="3"/>` })()) }),
})
/* ---------- end of the statement pieces ---------- */

/* ---------- fabric textures: 256 px repeating greys, 128 = no change ---------- */

// Each is a small landscape, lit from the upper left like the clothes.
const TILE = 256
function texture(height, depth) {
  const h = new Float32Array(TILE * TILE)
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) h[y * TILE + x] = height(x, y)
  const at = (x, y) => h[((y + TILE) % TILE) * TILE + ((x + TILE) % TILE)]
  const buf = Buffer.alloc(TILE * TILE)
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const slope = (at(x + 1, y) - at(x - 1, y)) * 0.6 + (at(x, y + 1) - at(x, y - 1)) * 0.8
    buf[y * TILE + x] = Math.max(0, Math.min(255, 128 + depth[0] * 127 * slope + depth[1] * 127 * at(x, y)))
  }
  return sharp(buf, { raw: { width: TILE, height: TILE, channels: 1 } }).png().toBuffer()
}
const hash = (x, y, k = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453
  return (v - Math.floor(v)) * 2 - 1
}
// Smooth random hills, cw by ch pixels each, that repeat with the tile.
const hills = (x, y, cw, ch = cw, k = 0) => {
  const [mx, my] = [TILE / cw, TILE / ch]
  const [i, j] = [Math.floor(x / cw), Math.floor(y / ch)]
  const [u, v] = [x / cw - i, y / ch - j].map((t) => t * t * (3 - 2 * t))
  const h = (a, b) => hash(((a % mx) + mx) % mx, ((b % my) + my) % my, k)
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
}
// Pebbles: distance to the nearest edge between scattered points.
const pebbles = (x, y, c) => {
  const m = TILE / c
  let [a, b] = [9, 9]
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const [p, q] = [Math.floor(x / c) + i, Math.floor(y / c) + j]
    const [r, s] = [((p % m) + m) % m, ((q % m) + m) % m]
    const d = Math.hypot(p + 0.5 + hash(r, s, 1) * 0.42 - x / c, q + 0.5 + hash(r, s, 2) * 0.42 - y / c)
    if (d < a) [a, b] = [d, a]
    else if (d < b) b = d
  }
  return Math.min(1, (b - a) * 3.2)
}
const TAU = Math.PI * 2
const FABRICS = {
  // Plain weave, fine and even
  cotton: [(x, y) => Math.sin((x / 8) * TAU) * Math.sin((y / 8) * TAU) * 0.6 + hills(x, y, 4) * 0.35 + hills(x, y, 32) * 0.25, [0.26, 0.12]],
  // Uneven threads both ways, with a thick one here and there
  linen: [(x, y) => { const [a, b] = [hills(x, y, 32, 4, 1), hills(x, y, 4, 32, 2)]; return a * 0.6 + b * 0.6 + Math.max(0, hills(x, y, 64, 4, 3) - 0.45) * 1.6 + Math.max(0, hills(x, y, 4, 64, 4) - 0.45) * 1.6 }, [0.3, 0.3]],
  // Diagonal ribs, worn in long vertical streaks
  denim: [(x, y) => Math.sin(((x + y) / 8) * TAU) * 0.55 + hills(x, y, 4, 32, 5) * 0.4 + hills(x, y, 4, 4, 6) * 0.3, [0.28, 0.34]],
  // Hardly any grain: its light comes from the folds
  silk: [(x, y) => hills(x, y, 128, 64, 7) * 0.7 + hills(x, y, 64, 4, 8) * 0.12, [0.3, 0.1]],
  // Short fibers in every direction
  wool: [(x, y) => hills(x, y, 16, 4, 9) * 0.28 + hills(x, y, 4, 16, 10) * 0.28 + hills(x, y, 4, 4, 11) * 0.5 + hash(x, y, 12) * 0.2, [0.26, 0.2]],
  // Rows of V-shaped stitches
  knit: [(x, y) => { const u = (x % 16) / 16; const v = (((y + Math.abs(u - 0.5) * 18) % 16) + 16) % 16 / 16; const arm = Math.sin(Math.min(1, Math.abs(u - 0.5) * 2.1) * Math.PI); return arm * (0.45 + 0.55 * Math.sin(v * Math.PI)) + hills(x, y, 4, 4, 13) * 0.08 }, [0.42, 0.42]],
  // Small pebbles with fine creases between them
  leather: [(x, y) => pebbles(x, y, 8) * 0.55 + hills(x, y, 64, 64, 14) * 0.25, [0.32, 0.2]],
}

/* ---------- prints: 280 px repeating tiles in their own colors ---------- */

const P = 280
// Scatter spots that keep their distance, also across the tile's edges.
function scatter(gapSize, tries = 1500) {
  const out = []
  for (let i = 0; i < tries; i++) {
    const [x, y] = [rnd(0, P), rnd(0, P)]
    const far = ([a, b]) => Math.hypot(Math.min(Math.abs(a - x), P - Math.abs(a - x)), Math.min(Math.abs(b - y), P - Math.abs(b - y))) > gapSize
    if (out.every(far)) out.push([x, y])
  }
  return out
}
// Draw a motif at each spot, and again wherever it crosses an edge.
const tiled = (spots, motif) =>
  spots.map(([x, y], i) => {
    const m = motif(i)
    return [-P, 0, P].flatMap((dx) => [-P, 0, P].map((dy) => (x + dx > -50 && x + dx < P + 50 && y + dy > -50 && y + dy < P + 50 ? `<g transform="translate(${n(x + dx)} ${n(y + dy)})">${m}</g>` : ''))).join('')
  }).join('')
const blob = (r, wob = 0.3, k = 7) => curve(Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; const q = r * rnd(1 - wob, 1 + wob); return [Math.cos(a) * q, Math.sin(a) * q] }), true)

const PRINTS = {
  leopard: () => tiled(scatter(37), (i) => {
    if (i % 5 === 4) return `<path d="${blob(6.5)}" fill="#1a1210"/>`
    // A rosette: a broken, uneven ring round a warm middle.
    const [R, squash] = [rnd(10, 13), rnd(0.72, 1)]
    let from = rnd(0, 360)
    const ring = Array.from({ length: i % 2 ? 2 : 3 }, (_, k) => {
      const sweep = rnd(68, 104) * (i % 2 ? 1.4 : 1)
      const pts = [0, 0.33, 0.66, 1].map((t) => { const g = ((from + sweep * t) * Math.PI) / 180; const q = R * rnd(0.88, 1.12); return [Math.cos(g) * q, Math.sin(g) * q * squash] })
      from += sweep + rnd(26, 44)
      return `<path d="${curve(pts)}" fill="none" stroke="#1a1210" stroke-width="${n(rnd(6, 8.5))}" stroke-linecap="round"/>`
    }).join('')
    return `<path d="${blob(R * 0.8)}" fill="#7a2e0c" opacity=".45"/>${ring}`
  }),
  dots: () => tiled([0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [0, 1, 2, 3].map((j) => [i * 35 + 17, j * 70 + (i % 2 ? 52 : 17)])), () => `<path d="${blob(9, 0.08)}" fill="#fff"/>`),
  stripes: () => Array.from({ length: 7 }, (_, i) => `<path d="M0 ${i * 40 + 20}q70 -4 140 0t140 0" stroke="#fff" stroke-width="15" fill="none"/>`).join(''),
  check: () => Array.from({ length: 4 }, (_, i) => `<path d="M${i * 70 + 24} 0v280M0 ${i * 70 + 24}h280" stroke="#fff" stroke-width="22" opacity=".34"/><path d="M${i * 70 + 54} 0v280M0 ${i * 70 + 54}h280" stroke="#fff" stroke-width="3.5" opacity=".75"/>`).join(''),
  floral: () => tiled(scatter(54), (i) => {
    const [petal, heart] = [['#f2557f', '#ffd24a'], ['#fff3e2', '#f08a24'], ['#ffb52e', '#b3341f'], ['#6fb7e8', '#fff3e2']][i % 4]
    const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-10" rx="7.5" ry="10" transform="rotate(${a})" fill="${petal}" stroke="#2a1b1b" stroke-width="1.6"/>`).join('')
    return `<g transform="rotate(${n(rnd(0, 72))})"><path d="M8 10q16 2 20 16q-16 0 -20 -16M-8 10q-16 2 -20 16q16 0 20 -16" fill="#2f7d57" stroke="#2a1b1b" stroke-width="1.6"/>${petals}<circle r="5" fill="${heart}" stroke="#2a1b1b" stroke-width="1.6"/></g>`
  }),
  brush: () => tiled(scatter(46), (i) => {
    const c = ['#ff5a36', '#ffd23c', '#2f7de1', '#17b59a', '#ff7fb6', '#ffffff'][i % 6]
    return `<g transform="rotate(${n(rnd(-60, 30))})">${[-8, -3, 2, 7].map((y) => `<path d="M${n(rnd(-26, -18))} ${y}q20 ${n(rnd(-6, 6))} ${n(rnd(38, 52))} 0" stroke="${c}" stroke-width="6" stroke-linecap="round" fill="none"/>`).join('')}</g>`
  }),
}

/* ---------- the closet behind a finished look, 1800 x 2400 ---------- */

// The figure stands at x 900 with feet near y 2020. A phone shows about
// x 360 to 1440, so the closet lives there and the walls fill wider screens.
// The closet in separate see-through layers. The ones in greys take any color.
function closetLayers(w, h) {
  const layers = {}
  let s = ''
  const done = (name) => { layers[name] = s; s = '' }
  const ink = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`
  const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${ink} ${more}/>`
  const box = (x, y, bw, bh, fill) => shape(`M${x} ${y}h${bw}v${bh}h${-bw}Z`, fill)
  const thin = (d, c = INK, sw = 3, o = 0.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" opacity="${o}"/>`
  const smooth = (...pts) => curve(pts, true)

  // Wall, and the papers that go over it
  s += `<rect width="${w}" height="${h}" fill="#dcdcdc"/>`
  done('wall')
  for (let row = 0; row < 10; row++) for (let col = 0; col < 12; col++) {
    const [x, y] = [col * 160 + (row % 2) * 80, row * 200 + 60]
    if (x > 330 && x < 1470) continue
    s += `<g transform="translate(${x} ${y}) rotate(${(row * 47 + col * 31) % 60 - 30})"><path d="M0 0q-20 60 10 120" fill="none" stroke="#2f7d6b" stroke-width="5"/><path d="M-4 50q-44 -6 -52 -38q40 0 52 38M2 78q42 -2 54 -36q-44 0 -54 36" fill="#3f9d84" stroke="#1f5d4f" stroke-width="3"/><circle r="26" fill="#e8415f" stroke="#8d1f38" stroke-width="4"/><path d="M-12 4q2 -18 16 -14q12 6 2 16q-10 6 -12 -4M-20 -6q12 -20 32 -10" fill="none" stroke="#ffd0d8" stroke-width="4" stroke-linecap="round"/></g>`
  }

  done('paper-roses')
  for (let x = 0; x < w; x += 90) s += `<path d="M${x} 0h34v1830h-34Z" fill="#fff" opacity=".5"/><path d="M${x + 50} 0V1830" stroke="#fff" stroke-width="5" opacity=".5"/>`
  done('paper-stripes')
  for (let row = 0; row < 14; row++) for (let col = 0; col < 14; col++) {
    const [x, y, r0] = [col * 140 + (row % 2) * 70, row * 140 + 40, (row * 7 + col * 5) % 3 ? 15 : 28]
    s += `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + row; const q = i % 2 ? r0 * 0.45 : r0; return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}` }).join('L')}Z" fill="#fff6cf" stroke="#fff6cf" stroke-width="6" stroke-linejoin="round" opacity=".9"/>`
  }
  done('paper-stars')

  // Floorboards
  s += `<rect y="1830" width="${w}" height="${h - 1830}" fill="#dcdcdc"/>`
  for (let i = -14; i <= 14; i++) s += thin(`M${900 + i * 95} 1830L${900 + i * 190} ${h}`, '#5a5a5a', 4, 0.6)
  for (const [x, y, l] of [[300, 1900, 90], [1330, 1950, 120], [620, 2290, 190], [1120, 2330, 180], [240, 2140, 150], [1480, 2160, 170], [820, 1865, 80]]) s += thin(`M${x} ${y}h${l}`, '#5a5a5a', 4, 0.5)

  done('floor')

  // Inside of the closet
  s += '<rect x="400" y="110" width="1000" height="1720" fill="#dcdcdc"/>'
  for (let x = 470; x < 1400; x += 72) s += thin(`M${x} 110V1830`, '#6a6a6a', 4, 0.5)
  s += '<path d="M400 110h1000v1720h-54V190H454v1640h-54Z" fill="#000" opacity=".2"/>'

  done('inside')

  // Shelf, rail, drawers for bags, and wide shelves for shoes
  s += '<rect x="400" y="326" width="1000" height="60" fill="#000" opacity=".18"/><rect x="404" y="1352" width="262" height="478" fill="#000" opacity=".2"/>'
  s += box(400, 298, 1000, 28, '#dcdcdc') + shape('M400 392h1000v18H400Z', '#a9a9a9') + thin('M410 397h980', '#f2f2f2', 4, 0.9)
  s += box(404, 1352, 246, 478, '#cacaca') + box(396, 1330, 264, 24, '#eaeaea')
  for (const y of [1374, 1528, 1682]) s += box(420, y, 214, 134, '#dcdcdc') + thin(`M436 ${y + 22}q80 8 170 0M440 ${y + 112}q90 -8 176 0`, '#8a8a8a', 3, 0.6)
  s += box(1092, 1330, 304, 500, '#cacaca') + box(1084, 1316, 320, 26, '#eaeaea') + box(1106, 1564, 276, 20, '#eaeaea')
  done('furniture')

  // Things that keep their own colors. The gaps on the shelf are for the hats.
  for (const [y, hh] of [[1344, 220], [1586, 232]]) s += box(1108, y, 272, hh, '#fdf3dd') + `<path d="M1108 ${y}h272v26h-250v${hh - 26}h-22Z" fill="#b98a4e" opacity=".22"/>`
  for (const y of [1374, 1528, 1682]) s += shape(smooth([514, y + 66], [527, y + 53], [540, y + 66], [527, y + 79]), '#f6e3b8')
  s += box(638, 176, 176, 122, '#d8433f') + box(638, 212, 176, 14, '#f6d9a8') + thin('M690 176q0 -30 36 -30t36 30', INK, 9, 1)
  s += shape(smooth([986, 298, 1], [986, 196, 1], [1150, 196, 1], [1150, 298, 1]), '#f5c93f') + shape('M976 170h184v34h-184Z', '#f7dd7d') + thin('M1030 204V298M1068 204V298M1106 204V298', '#b8791a', 8, 0.8) + shape('M1068 170q-44 -40 -40 -4q2 10 40 4q38 6 40 -4q4 -36 -40 4Z', '#e2568a')
  for (const [i, c] of ['#3b6fc4', '#f3ead6', '#e0703a', '#7a4fa3'].entries()) s += box(836 + (i % 2) * 6, 274 - i * 24, 122 - i * 6, 24, c)

  // Frame, skirting and a string of lights
  s += box(342, 60, 58, 1780, '#fbeacb') + box(1400, 60, 58, 1780, '#fbeacb') + box(322, 40, 1156, 70, '#fbeacb') + thin('M370 130V1820M1430 130V1820M350 76H1450', '#c79a5b', 4, 0.8)
  s += box(-10, 1760, 352, 74, '#fbeacb') + box(1458, 1760, 352, 74, '#fbeacb')
  done('trim')
  s += thin('M400 116Q525 196 650 116Q775 196 900 116Q1025 196 1150 116Q1275 196 1400 116', INK, 4, 0.9)
  for (let i = 0; i < 17; i++) {
    const x = 416 + i * 60.5
    const y = 118 + 38 * Math.abs(Math.sin(((x - 400) / 250) * Math.PI))
    s += `<circle cx="${n(x)}" cy="${n(y + 12)}" r="24" fill="#fff3b0" opacity=".45"/>` + shape(smooth([x - 8, y], [x + 8, y], [x + 9, y + 18], [x, y + 28], [x - 9, y + 18]), ['#ffd64f', '#ff8a5c', '#ff9cc4', '#fff3c4'][i % 4])
  }

  done('lights')

  // Rugs
  for (let i = 0; i <= 34; i++) for (const [y, d] of [[1900, -20], [2250, 24]]) { const x = (y < 2000 ? 510 : 410) + i * (y < 2000 ? 23 : 28.8); s += thin(`M${n(x)} ${y}l${i % 2 ? 4 : -4} ${d}`, '#f7e2b5', 7, 1) }
  const rug = 'M506 1896H1294L1392 2254H408Z'
  s += `<clipPath id="rug"><path d="${rug}"/></clipPath>` + shape(rug, '#d6336c') + '<g clip-path="url(#rug)">'
  for (const [y, hh, fill, spot, dx] of [[1918, 46, '#f7b733', '#7a3fa0', 66], [1984, 66, '#2f8f9d', '#ffd9e6', 86], [2074, 72, '#f2703d', '#fff0c9', 98], [2170, 58, '#7a4fa3', '#f7b733', 80]]) {
    s += `<path d="M380 ${y}h1040v${hh}H380Z" fill="${fill}" stroke="${INK}" stroke-width="4"/>`
    for (let x = 400; x < 1420; x += dx) s += `<path d="M${x} ${y + hh / 2}l${dx * 0.32} ${-hh * 0.34}l${dx * 0.32} ${hh * 0.34}l${-dx * 0.32} ${hh * 0.34}Z" fill="${spot}" stroke="${INK}" stroke-width="3"/>`
  }
  s += '</g>'
  done('rug-stripes')
  s += `<clipPath id="rug2"><path d="${rug}"/></clipPath>` + shape(rug, '#fbf4e4') + '<g clip-path="url(#rug2)">'
  for (let row = 0, y = 1896; row < 6; row++) {
    const hh = 48 + row * 5
    for (let col = 0; col < 12; col++) if ((row + col) % 2) {
      const at = (c, yy) => { const t = (yy - 1896) / 358; const [l, rr] = [506 - 98 * t, 1294 + 98 * t]; return n(l + ((rr - l) * c) / 12) }
      s += `<path d="M${at(col, y)} ${y}H${at(col + 1, y)}L${at(col + 1, y + hh)} ${y + hh}H${at(col, y + hh)}Z" fill="#26262b"/>`
    }
    y += hh
  }
  s += '</g>'
  done('rug-checks')
  for (const [rx, c] of [[500, '#f58fb2'], [410, '#fff0c9'], [320, '#f2703d'], [225, '#ffd9e6'], [120, '#e8415f']]) s += `<ellipse cx="900" cy="2070" rx="${rx}" ry="${n(rx * 0.37)}" fill="${c}" stroke="${INK}" stroke-width="4"/>`
  done('rug-round')

  // A cat, keeping an eye on things
  const fur = '#6f7486'
  s += '<ellipse cx="512" cy="2076" rx="104" ry="20" fill="#3a1d10" opacity=".35"/>'
  s += `<path d="M570 2050q74 8 60 -50q-6 -26 -26 -16" fill="none" stroke="${INK}" stroke-width="32" stroke-linecap="round"/><path d="M570 2050q74 8 60 -50q-6 -26 -26 -16" fill="none" stroke="${fur}" stroke-width="22" stroke-linecap="round"/>`
  s += shape(smooth([512, 1900], [562, 1950], [582, 2030], [566, 2074], [458, 2074], [442, 2030], [462, 1950]), fur)
  s += shape(smooth([470, 2078], [474, 2050], [494, 2050], [500, 2078]), '#f3efe6') + shape(smooth([524, 2078], [530, 2050], [550, 2050], [554, 2078]), '#f3efe6')
  s += shape('M452 1862L448 1800L488 1828Q512 1820 536 1828L576 1800L572 1862Q580 1926 512 1930Q444 1926 452 1862Z', fur)
  s += '<path d="M458 1816l22 18l-20 14ZM566 1816l-22 18l20 14Z" fill="#f2a0b5"/>'
  for (const x of [484, 540]) s += `<ellipse cx="${x}" cy="1872" rx="14" ry="15" fill="#f5d547" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="1872" rx="5" ry="12" fill="#16120f"/><circle cx="${x + 3}" cy="1866" r="3" fill="#fff"/>`
  s += '<path d="M504 1892h16l-8 9Z" fill="#f2a0b5"/>' + thin('M512 1901q-10 12 -20 4M512 1901q10 12 20 4M470 1896l-44 -8M470 1904l-42 6M554 1896l44 -8M554 1904l42 6', INK, 3, 0.9) + thin('M500 1830v18M512 1828v22M524 1830v18M452 1980q18 6 28 0M450 2006q18 6 28 0M572 1980q-18 6 -28 0M576 2006q-18 6 -28 0', '#3d404d', 6, 0.8)

  done('cat')

  // A plant, front right
  s += '<g transform="translate(66 96)">'
  s += '<ellipse cx="1352" cy="2110" rx="92" ry="18" fill="#3a1d10" opacity=".35"/>'
  for (const [turn, len, c] of [[-58, 170, '#2f8a5b'], [56, 176, '#2f8a5b'], [-32, 226, '#48a86f'], [30, 232, '#48a86f'], [-8, 262, '#5fbf7f'], [12, 210, '#3a9a66']])
    s += `<g transform="translate(1352 1976) rotate(${turn})">${shape(`M0 0Q-42 ${-len * 0.5} 0 ${-len}Q42 ${-len * 0.5} 0 0Z`, c)}${thin(`M0 -8V${-len + 20}`, '#1d5c3b', 4, 0.8)}</g>`
  s += shape('M1290 1972h124l-16 138h-92Z', '#f06f4f') + box(1282, 1950, 140, 30, '#f58f6b') + thin('M1302 2030l14 -20l14 20l14 -20l14 20l14 -20l14 20l14 -20', '#fff0c9', 6, 1)
  s += '</g>'
  done('plant')
  return layers
}

/* ---------- write files ---------- */

// Hand-drawn wobble: every pixel is nudged by a smooth random amount. It
// depends only on the place on the canvas, so separate layers still line up.
function makeNudge(w, h) {
  const nudge = new Float32Array(w * h * 2)
  const CELL = 42
  const cols = Math.ceil(w / CELL) + 2
  const grid = Array.from({ length: cols * (Math.ceil(h / CELL) + 2) * 2 }, () => rnd(-1, 1))
  const ease = (t) => t * t * (3 - 2 * t)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [i, j] = [Math.floor(x / CELL), Math.floor(y / CELL)]
    const [u, v] = [ease(x / CELL - i), ease(y / CELL - j)]
    for (let k = 0; k < 2; k++) {
      const g = (p, q) => grid[((j + q) * cols + i + p) * 2 + k]
      nudge[(y * w + x) * 2 + k] = 2.8 * ((g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v)
    }
  }
  return nudge
}

/* ---------- the pose: everything above is drawn standing straight, then
   stretched and swayed together into a long-legged fashion sketch ---------- */

const TOP = 70 // extra room above, for big hair
const OUT_H = 2240
const FINE = 1.4 // drawn this much larger, so stretching stays sharp
const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }
const along = (list, v, ease = (t) => t) => {
  const i = list.findIndex(([at]) => at > v)
  if (i < 1) return list[i < 0 ? list.length - 1 : 0][1]
  const [[a, p], [b, q]] = [list[i - 1], list[i]]
  return p + (q - p) * ease((v - a) / (b - a))
}
// [height in the finished pose, height in the straight drawing]
const TALL = [[-70, -70], [332, 332], [410, 385], [520, 495], [878, 880], [1034, 1010], [1914, 1560], [2170, 1816]]
// By height in the straight drawing: how wide, and how far feet come together.
const SLIM = [[330, 1], [366, 0.92], [420, 0.9], [600, 0.87], [690, 0.82], [800, 0.87], [900, 0.92], [1060, 0.88], [1250, 0.86], [1420, 0.88], [1570, 0.92]]
// By height in the pose: hips out to one side, shoulders and hips tipped.
const SWAY = [[300, 0], [440, -11], [700, 2], [900, 27], [1420, 14], [1960, 0]]
const TIP = [[340, 0], [450, 0.08], [600, 0.01], [760, -0.08], [960, -0.09], [1200, 0]]
// A runway walk: one foot lands in front of the other. [height, sideways]
const FRONT_LEG = [[930, 0], [1200, -8], [1440, -38], [1640, -58], [1960, -62]]
const BACK_LEG = [[930, 0], [1200, 10], [1460, 24], [1700, 20], [1960, 10]]
const BACK_LIFT = [[1100, 0], [1900, 50]]
// The middle of the right arm as drawn, and where the same points go in the
// finished picture: one arm hangs, the other bends with its hand at the hip.
const ARM_LINE = [[84, 402], [118, 440], [152, 555], [180, 665], [208, 775], [231, 880], [243, 950], [250, 1016]]
const HANGS = [[572, 498], [603, 532], [637, 648], [652, 762], [666, 878], [682, 985], [688, 1050], [690, 1112]]
const BENDS = [[424, 502], [389, 538], [338, 655], [292, 790], [345, 872], [402, 934], [432, 975], [452, 1015]]

function tube(from, to, side) {
  const dense = (pts) => {
    const out = []
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 14; k++) {
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]
      const t = k / 14
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)))
    }
    return [...out, pts.at(-1)]
  }
  const [src, dst] = [dense(from.map(([x, y]) => [CX + side * x, y])), dense(to)]
  const map = new Float32Array(W * OUT_H * 2).fill(-1)
  const [x0, x1] = side > 0 ? [CX + 40, W] : [0, CX]
  for (let y = 400; y < 1330; y++) for (let x = x0; x < x1; x++) {
    let best = 1e9
    let at = 0
    for (let i = 0; i < dst.length; i++) {
      const d = (dst[i][0] - x) ** 2 + (dst[i][1] - y) ** 2
      if (d < best) [best, at] = [d, i]
    }
    if (best > 150 ** 2) continue
    const [i, j] = [Math.max(0, at - 1), Math.min(dst.length - 1, at + 1)]
    const dir = (l) => { const [dx, dy] = [l[j][0] - l[i][0], l[j][1] - l[i][1]]; const len = Math.hypot(dx, dy); return [dx / len, dy / len, len] }
    const [d, e] = [dir(dst), dir(src)]
    const [ox, oy] = [x - dst[at][0], y - dst[at][1]]
    const down = ((ox * d[0] + oy * d[1]) * e[2]) / d[2]
    const across = (oy * d[0] - ox * d[1]) / 0.94
    const o = (y * W + x) * 2
    map[o] = (src[at][0] + e[0] * down - e[1] * across) * FINE
    map[o + 1] = (src[at][1] + e[1] * down + e[0] * across + TOP) * FINE
  }
  return map
}

// Where each finished pixel comes from. leg: 1 front, -1 back, 0 neither.
function makePose(leg = 0) {
  const map = new Float32Array(W * OUT_H * 2).fill(-1)
  for (let Y = 0; Y < OUT_H; Y++) for (let X = 0; X < W; X++) {
    let x = X - CX
    let y = Y - TOP
    if (leg < 0) y += along(BACK_LIFT, y, smooth)
    if (leg) x -= along(leg > 0 ? FRONT_LEG : BACK_LEG, y, smooth)
    x -= along(SWAY, y, smooth)
    y = along(TALL, y - along(TIP, y, smooth) * x)
    x /= along(SLIM, y, smooth)
    if (leg && x * leg < -1.5) continue
    const o = (Y * W + X) * 2
    map[o] = (x + CX) * FINE
    map[o + 1] = (y + TOP) * FINE
  }
  return map
}
function wobble(src, W, H, nudge) {
  const map = new Float32Array(nudge.length)
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 2) {
    map[o] = x + nudge[o]
    map[o + 1] = y + nudge[o + 1]
  }
  return bend(src, W, H, map, W, H)
}
// Builds a picture by looking up where each of its pixels comes from.
function bend(src, W, H, map, outW, outH, out = Buffer.alloc(outW * outH * 4), shade = 0) {
  for (let p = 0; p < outW * outH; p++) {
    if (map[p * 2] < 0) continue
    const o = p * 4
    const dim = shade && smooth((p / outW - 1010) / 200)
    const sx = Math.min(W - 1.001, Math.max(0, map[p * 2]))
    const sy = Math.min(H - 1.001, Math.max(0, map[p * 2 + 1]))
    const i = sx | 0
    const j = sy | 0
    const u = sx - i
    const v = sy - j
    const q = (j * W + i) * 4
    // Weight colors by alpha so edges do not pick up black.
    const a = (1 - u) * (1 - v) * src[q + 3]
    const b = u * (1 - v) * src[q + 7]
    const c = (1 - u) * v * src[q + W * 4 + 3]
    const d = u * v * src[q + W * 4 + 7]
    const alpha = a + b + c + d
    if (alpha < 0.5) continue
    // Lay it over what is already there.
    const under = out[o + 3] * (1 - alpha / 255)
    for (let k = 0; k < 3; k++) {
      const v = ((a * src[q + k] + b * src[q + 4 + k] + c * src[q + W * 4 + k] + d * src[q + W * 4 + 4 + k]) / alpha) * (dim ? 1 - dim * shade[k] : 1)
      out[o + k] = (v * alpha + out[o + k] * under) / (alpha + under)
    }
    out[o + 3] = alpha + under
  }
  return out
}

let wrote = 0
let kept = 0
const jobs = []
const save = (name, make) => jobs.push(async () => {
  const file = join(OUT, name)
  if (!FORCE && (await access(file).then(() => true, () => false))) return void kept++
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, await make())
  wrote++
})
let pose
// How much darker the back leg is: red, green, blue.
const CLOTH_SHADE = [0.17, 0.17, 0.17]
const SKIN_SHADE = [0.07, 0.16, 0.2]
// hide: whatever the front leg wears, which the back leg's piece passes behind.
const png = (inner, legs = false, shade = CLOTH_SHADE, hide = '') => async () => {
  pose ??= { rest: makePose(), front: makePose(1), back: makePose(-1), hangs: tube(ARM_LINE, HANGS, 1), bends: tube(ARM_LINE, BENDS, -1) }
  const [w, h] = [Math.round(W * FINE), Math.round((H + TOP) * FINE)]
  const out = Buffer.alloc(W * OUT_H * 4)
  const lay = async (art, maps, out) => {
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 ${-TOP} ${W} ${H + TOP}">${DEFS}${art}</svg>`)
    const raw = await sharp(svg).ensureAlpha().raw().toBuffer()
    for (const m of maps) bend(raw, w, h, pose[m], W, OUT_H, out, m === 'back' ? shade : 0)
  }
  const arm = inner.match(/<!--arms-->([^]*?)<!--\/arms-->/)?.[1]
  if (arm) await lay(arm, ['hangs', 'bends'], out)
  const rest = inner.replace(/<!--arms-->[^]*?<!--\/arms-->/, '')
  if (hide) {
    await lay(rest, ['back'], out)
    const cover = Buffer.alloc(out.length)
    await lay(hide, ['front'], cover)
    for (let i = 3; i < out.length; i += 4) out[i] *= 1 - cover[i] / 255
    await lay(rest, ['front'], out)
  } else await lay(rest, legs ? ['back', 'front'] : ['rest'], out)
  return sharp(out, { raw: { width: W, height: OUT_H, channels: 4 } }).png({ palette: true, quality: 95, effort: 4 }).toBuffer()
}
// Pieces with a leg each, which cross with the walk.
const LEGGED = /jeans|trousers|pants|shorts|tights|fishnets|sneakers|flats|loafers|heels|boots/

for (const [who, skin] of Object.entries(PEOPLE)) {
  save(`avatar/${who}/body.png`, png(body(skin), true, SKIN_SHADE))
  save(`avatar/${who}/bare.png`, png(body(skin, true), true, SKIN_SHADE))
}
// Where a tucked-in top is erased: below the waist, between the arms.
save('avatar/tuck-mask.png', png(`<path d="${sym([[0, 708, 1], [94, 708, 1], [112, 698], [127, 682], [133, 664, 1], [138, 664, 1], [148, 730, 1], [184, 900, 1], [184, 1100, 1], [0, 1100, 1]])}" fill="#000"/>`))
for (const [id, make] of Object.entries(ITEMS)) {
  const { main, detail, back } = make()
  const legs = LEGGED.test(id)
  const shin = /sneakers|flats|loafers|heels|boots/.test(id) ? both(`<path d="${curve(LIMB.map(([x, y]) => [CX + x, y]), true)}"/>`) : ''
  save(`items/${id}.png`, png(main, legs, CLOTH_SHADE, shin))
  if (detail) save(`items/${id}.detail.png`, png(detail, legs, CLOTH_SHADE, legs ? shin + main : ''))
  if (back) save(`items/${id}.back.png`, png(back, legs))
}

// Shoes again, seen from the side, for the closet shelf and the store: on her
// feet they are too small to recognize. Heel left, toe right, ground at y 300.
// upper is tinted, detail keeps its own colors.
const seam = (d, w = 4, c = '#8f8f8f') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const side = (d, inside, shade) => `<path d="${d}" fill="#dcdcdc"/>` + (shade ? `<path d="${shade}" fill="#b9b9b9"/>` : '') + (inside ? `<path d="${inside}" fill="#8a8a8a"/>` : '') + seam(d, 5, '#6e6e6e')
const outsole = (d, c) => `<path d="${d}" fill="${c}" stroke="#4d4d4d" stroke-width="4" stroke-linejoin="round"/>`
const threads = (list) => list.map(([x, y, u, v]) => seam(`M${x} ${y}L${u} ${v}`, 9, '#4d4d4d') + seam(`M${x} ${y}L${u} ${v}`, 5.5, '#fff')).join('')
const PAIRS = {
  'low-sneakers': {
    upper: side('M58 142Q50 210 60 268H398Q402 232 362 218Q306 202 262 158L238 122Q226 116 214 126Q150 150 92 124Q70 118 58 142Z', 'M64 140Q76 122 92 126Q150 152 214 128Q150 176 64 140Z', 'M58 200Q50 240 60 268H200Q110 256 58 200Z') + seam('M330 208Q306 232 312 266') + seam('M252 156Q206 200 214 266M98 128Q116 190 100 266'),
    detail: outsole('M50 262H402Q412 292 392 300H64Q44 294 50 262Z', '#f7f5ef') + seam('M58 280H402', 3, '#b5b0a4') + threads([[232, 152, 262, 140], [246, 172, 280, 158], [264, 190, 300, 176], [286, 206, 322, 192]]),
  },
  'chunky-sneakers': {
    upper: side('M58 120Q50 190 58 244H400Q406 208 362 194Q306 180 262 138L236 100Q224 94 212 104Q150 130 92 102Q68 94 58 120Z', 'M64 118Q76 100 92 104Q150 132 212 106Q150 156 64 118Z', 'M56 180Q50 220 58 244H210Q110 236 56 180Z') + seam('M330 184Q300 212 306 242M150 128Q210 180 300 222M96 108Q120 176 96 242M120 236Q190 176 236 150'),
    detail: outsole('M40 238Q200 252 408 236Q424 266 414 292Q400 302 372 300H70Q36 300 34 274Q32 250 40 238Z', '#f1eee6') + seam('M44 268Q90 252 130 270T220 270T310 268T410 264', 4, '#a9a393') + threads([[230, 132, 262, 120], [246, 152, 280, 138], [266, 170, 302, 156], [290, 184, 326, 170]]),
  },
  'ballet-flats': {
    upper: side('M54 214Q48 262 60 294H376Q410 292 400 268Q376 236 318 226Q296 222 284 236Q240 272 160 262Q100 252 78 212Q64 200 54 214Z', 'M78 212Q100 252 160 262Q240 272 284 236Q250 250 190 246Q116 238 78 212Z', 'M54 250Q52 276 60 294H300Q120 290 54 250Z') + `<path d="M306 226Q276 196 274 222Q276 238 306 230Q336 240 340 222Q336 198 306 226Z" fill="#dcdcdc" stroke="#6e6e6e" stroke-width="4" stroke-linejoin="round"/>` + seam('M56 294H384', 9, '#4d4d4d'),
  },
  loafers: {
    upper: side('M56 184Q46 240 58 276H400Q408 238 356 218Q304 200 274 170Q248 152 224 174Q150 204 88 176Q66 166 56 184Z', 'M62 184Q74 170 88 178Q150 206 224 176Q160 226 62 184Z', 'M54 230Q50 256 58 276H240Q110 266 54 230Z') + seam('M282 180Q300 226 392 238', 5) + '<path d="M232 176L304 204L292 238L212 212Z" fill="#cfcfcf" stroke="#6e6e6e" stroke-width="4" stroke-linejoin="round"/>',
    detail: outsole('M52 272H404Q410 288 396 294H140V300H56Z', '#2c2a29') + '<rect x="238" y="194" width="38" height="20" rx="9" transform="rotate(18 257 204)" fill="none" stroke="#7a5a1c" stroke-width="11"/><rect x="238" y="194" width="38" height="20" rx="9" transform="rotate(18 257 204)" fill="none" stroke="#e8bd55" stroke-width="6"/>',
  },
  'pointed-heels': {
    upper: side('M62 116Q44 160 58 204L74 300H88L104 214Q160 206 206 252Q240 288 296 298H424Q414 284 356 262Q306 240 280 210Q262 200 246 210Q160 222 92 120Q76 104 62 116Z', 'M92 120Q160 222 246 210Q200 200 160 170Q120 140 92 120Z', 'M54 176Q58 196 74 300H88L104 214Q160 206 206 252Q240 288 296 298Q220 270 190 226Q150 190 54 176Z'),
  },
  'strappy-heels': {
    upper: side('M60 178Q52 192 58 208L74 300H88L102 214Q160 210 206 254Q240 290 296 298H412Q404 284 340 280Q270 268 226 222Q170 178 92 176Q72 170 60 178Z') +
      side('M284 268Q290 224 332 214Q372 212 392 276L366 280Q352 238 334 238Q314 242 312 276Z') + side('M54 176Q50 116 62 84H84Q78 120 90 176Z') + side('M56 98Q110 128 160 96L166 116Q110 150 56 120Z') + `<circle cx="150" cy="112" r="8" fill="#f4f4f4" stroke="#6e6e6e" stroke-width="4"/>`,
  },
  'ankle-boots': {
    upper: side('M74 24H222Q214 96 236 142Q292 184 352 204Q404 222 400 270H60Q50 216 74 156Q88 100 74 24Z', '', 'M76 40Q98 110 76 170Q60 216 60 270H220Q110 250 104 170Q112 100 100 30Z') + seam('M236 142Q210 166 170 168M318 192Q296 226 306 268') + '<path d="M128 26Q124 90 142 146L184 144Q170 90 176 26Z" fill="#a4a4a4" stroke="#6e6e6e" stroke-width="4"/>',
    detail: outsole('M54 266H404Q412 284 398 290H150L142 300H60Z', '#262424'),
  },
  'knee-boots': {
    upper: side('M66 -330Q150 -352 246 -330Q250 -180 224 -60Q206 60 236 142Q292 184 352 204Q404 222 400 270H60Q50 216 74 156Q92 60 78 -60Q54 -200 66 -330Z', '', 'M70 -300Q70 -180 94 -60Q104 80 84 160Q60 216 60 270H220Q112 250 112 160Q124 60 112 -60Q88 -200 96 -322Z') + seam('M92 78Q150 104 208 74M94 104Q150 128 206 102M320 192Q296 226 306 268'),
    detail: outsole('M54 266H404Q412 284 398 290H150L142 300H60Z', '#262424'),
  },
  // Statement shoes
  'platform-heels': {
    upper: side('M50 96H110Q106 200 104 300H56Q58 210 50 96Z', '', 'M50 96H70Q76 210 72 300H56Z') + side('M256 250H420Q436 252 434 274L430 300H262Q246 290 256 250Z', '', 'M256 278H434L430 300H262Q252 294 256 278Z') +
      side('M58 88Q42 120 56 158Q150 164 206 216Q240 250 290 254H428Q430 222 376 204Q330 190 298 170Q276 158 258 172Q166 184 90 94Q72 74 58 88Z', 'M90 94Q166 184 258 172Q200 164 160 134Q120 108 90 94Z', 'M50 120Q52 146 56 158Q150 164 206 216Q240 250 290 254H340Q250 240 200 186Q140 140 50 120Z') +
      side('M56 100Q48 56 58 26H80Q74 66 88 100Z') + side('M54 22Q110 48 166 18L171 42Q112 72 53 46Z'),
    detail: '<rect x="138" y="22" width="22" height="26" rx="4" transform="rotate(-16 149 35)" fill="none" stroke="#7d5c26" stroke-width="9"/><rect x="138" y="22" width="22" height="26" rx="4" transform="rotate(-16 149 35)" fill="none" stroke="#e0b461" stroke-width="5"/>',
  },
  'slingback-heels': {
    upper: side('M60 214H100Q94 250 88 300H74Q72 250 60 214Z') + side('M56 206Q140 200 206 248Q240 284 300 292L296 300Q230 300 190 266Q140 226 60 226Z') + side('M190 246Q224 206 262 196Q284 188 306 206Q344 240 432 290Q430 300 412 300H296Q236 292 190 246Z', 'M196 244Q228 208 262 198Q280 192 296 204Q250 216 220 262Z', 'M214 262Q290 286 420 290L412 300H296Q246 290 214 262Z') +
      seam('M208 240Q150 176 70 132Q50 166 58 212', 14, '#6e6e6e') + seam('M208 240Q150 176 70 132Q50 166 58 212', 8, '#dcdcdc'),
    detail: '<rect x="292" y="206" width="34" height="20" rx="3" transform="rotate(38 309 216)" fill="#e0b461" stroke="#7d5c26" stroke-width="4"/>',
  },
  'lace-up-heels': {
    upper: [[-66, -14], [-14, 38], [38, 92]].map(([a, b]) => ['M66 ' + a + 'Q120 ' + (a + 12) + ' 158 ' + b, 'M158 ' + a + 'Q104 ' + (a + 12) + ' 66 ' + b].map((d) => seam(d, 16, '#6e6e6e') + seam(d, 10, '#dcdcdc')).join('')).join('') + seam('M112 -66Q60 -112 56 -76Q62 -54 112 -66Q166 -50 170 -76Q160 -112 112 -66L90 -20M112 -66L138 -24', 14, '#6e6e6e') + seam('M112 -66Q60 -112 56 -76Q62 -54 112 -66Q166 -50 170 -76Q160 -112 112 -66L90 -20M112 -66L138 -24', 8, '#dcdcdc') +
      side('M60 88Q44 140 58 190L76 300H86L102 200Q160 200 206 250Q240 288 296 298H426Q416 284 372 266Q330 250 300 222Q286 210 272 224Q250 256 214 226Q160 170 94 162Q92 120 96 90Q78 78 60 88Z', '', 'M52 150Q54 176 58 190L76 300H86L102 200Q160 200 206 250Q240 288 296 298H340Q250 280 204 220Q150 176 52 150Z'),
  },
  'ball-heels': {
    upper: side('M50 176Q42 196 58 208Q140 208 200 256Q240 292 300 300H424Q430 290 424 280H310Q260 276 220 238Q160 184 80 172Q60 168 50 176Z') + side('M236 262Q262 200 322 190Q392 188 424 284L400 290Q330 298 268 284Q246 276 236 262Z', '', 'M240 258Q330 280 420 268L424 284L400 290Q330 298 268 284Q246 276 240 258Z') + seam('M262 238Q330 224 404 244', 4) + side('M66 206H104L98 240H74Z'),
    detail: '<circle cx="86" cy="268" r="31" fill="#d9ac5a" stroke="#7d5c26" stroke-width="5"/><circle cx="76" cy="257" r="9" fill="#fff3d0"/><path d="M64 286Q92 300 112 276" fill="none" stroke="#b98c3e" stroke-width="6" stroke-linecap="round"/>',
  },
  'thigh-boots': {
    upper: side('M34 -510Q150 -486 276 -520Q286 -340 236 -160Q232 -40 214 40Q206 100 232 140Q270 190 330 226Q400 262 432 298H296Q240 288 206 252Q160 206 104 214L88 300H74L58 204Q50 160 70 100Q84 0 66 -120Q34 -330 34 -510Z', '', 'M34 -510Q56 -504 76 -502Q80 -320 104 -130Q118 20 96 120Q90 170 104 214L88 300H74L58 204Q50 160 70 100Q84 0 66 -120Q34 -330 34 -510Z') + seam('M78 -150Q150 -120 232 -168M88 -112Q160 -86 226 -122M92 96Q150 124 206 92M96 126Q150 146 212 122M190 -470Q200 -330 180 -200', 5),
  },
  // End of statement shoes
}
for (const [id, { upper, detail }] of Object.entries(PAIRS)) {
  // The far shoe peeks out behind the near one.
  const [w, h] = [640, id === 'thigh-boots' ? 900 : id === 'lace-up-heels' ? 500 : id === 'knee-boots' ? 780 : 420]
  const [near, far] = [`translate(26 ${h - 24 - 300})`, `translate(140 ${h - 66 - 300})`]
  const pair = (art, dim) => async () => {
    const svg = (g) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${g}</svg>`)).png().toBuffer()
    const [front, whole, behind] = await Promise.all([svg(`<g transform="${near}">${art}</g>`), svg(`<g transform="${near}">${upper + (detail ?? '')}</g>`), svg(`<g transform="${far}">${art}</g>`)])
    const shaded = await sharp(behind).linear([dim, dim, dim, 1], [0, 0, 0, 0]).composite([{ input: whole, blend: 'dest-out' }]).png().toBuffer()
    return sharp(shaded).composite([{ input: front }]).png({ palette: true, quality: 95 }).toBuffer()
  }
  save(`items/${id}.pair.png`, pair(upper, 0.86))
  if (detail) save(`items/${id}.pair.detail.png`, pair(detail, 0.86))
}
for (const [id, fn] of Object.entries(FABRICS)) save(`fabrics/${id}.png`, () => texture(...fn))
for (const [id, make] of Object.entries(PRINTS)) {
  const art = make()
  save(`prints/${id}.png`, () => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${P}" height="${P}">${art}</svg>`)).png().toBuffer())
}
// The room, a layer at a time, at three quarters of its size on screen.
{
  const [w, h] = [1800, 2400]
  let nudge
  for (const [name, art] of Object.entries(closetLayers(w, h))) save(`rooms/${name}.png`, async () => {
    const svg = (inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${DEFS}${inner}</svg>`)
    const pencil = await sharp(svg('<rect width="1800" height="2400" fill="url(#pencil)" opacity=".45"/>')).png().toBuffer()
    const raw = await sharp(svg(art)).composite([{ input: pencil, blend: 'atop' }]).ensureAlpha().raw().toBuffer()
    nudge ??= makeNudge(w, h)
    return sharp(wobble(raw, w, h, nudge), { raw: { width: w, height: h, channels: 4 } }).resize(w * 0.75).png({ palette: true, quality: 92, effort: 5 }).toBuffer()
  })
}
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()() }))
console.log(`Placeholder art: ${wrote} drawn, ${kept} existing files left alone.`)
