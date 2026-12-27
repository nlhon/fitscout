// Draws the placeholder wardrobe into public/wardrobe as transparent PNGs.
//
//   npm run art            fills in missing files only, so your own art is safe
//   npm run art -- --force redraws every placeholder, overwriting what is there
//
// Everything is drawn on one 1000 x 1800 canvas with the figure centred on
// x = 500. Shapes are given as distances from that centre line and mirrored.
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

const mirror = (s) => `<g transform="matrix(-1 0 0 1 ${W} 0)">${s}</g>`
const both = (s) => s + mirror(s)
const line = (pts, w = 5, c = '#9c9c9c', o = 0.75) =>
  `<path d="${curve(pts.map(([x, y, k]) => [CX + x, y, k]))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
const lines = (list, ...a) => list.map((p) => line(p, ...a)).join('')
const dot = (x, y, r, fill, extra = '') => `<circle cx="${CX + x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`

// A shaded piece of cloth. 220 grey is "exactly the chosen colour" once tinted.
function cloth(d, inside = '', fill = 'url(#cloth)') {
  const id = `c${uid++}`
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${inside}</g><path d="${d}" fill="none" stroke="#777" stroke-width="3.5" stroke-linejoin="round"/>`
}

const DEFS = `<defs>
<linearGradient id="cloth"><stop offset="0" stop-color="#ececec"/><stop offset=".3" stop-color="#dedede"/><stop offset=".68" stop-color="#d4d4d4"/><stop offset="1" stop-color="#ababab"/></linearGradient>
<linearGradient id="inner" x2="0" y2="1"><stop offset="0" stop-color="#777"/><stop offset="1" stop-color="#959595"/></linearGradient>
<linearGradient id="skin"><stop offset="0" stop-color="#c98f6d"/><stop offset=".55" stop-color="#bd8060"/><stop offset="1" stop-color="#a0664b"/></linearGradient>
<linearGradient id="base"><stop offset="0" stop-color="#efefed"/><stop offset="1" stop-color="#d2d1ce"/></linearGradient>
<linearGradient id="hair" x2=".7" y2="1"><stop offset="0" stop-color="#4b3a35"/><stop offset="1" stop-color="#231a19"/></linearGradient>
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

function body() {
  const skin = 'url(#skin)'
  const edge = 'stroke="#7f4c37" stroke-width="3" stroke-linejoin="round"'
  const hand = curve([[718, 872], [742, 868], [757, 905], [762, 945], [756, 985], [746, 1002], [736, 996], [728, 960], [714, 948], [710, 930], [716, 905]], true)
  const foot = curve([[533, 1570, 1], [578, 1570, 1], [584, 1640], [596, 1690], [582, 1712], [553, 1712], [540, 1692], [538, 1640]], true)
  const torso = sym([
    [0, 372], [29, 368], [62, 394], [116, 410], [142, 440], [118, 505], [110, 548], [96, 615], [85, 690], [106, 780],
    [127, 860], [123, 980], [96, 1220], [98, 1330], [74, 1580, 1], [40, 1580, 1], [32, 1340], [36, 1225], [14, 990], [5, 918], [0, 908],
  ])
  const base = sym([
    [0, 512], [44, 500], [66, 455], [72, 400, 1], [92, 403, 1], [98, 460], [116, 512], [110, 552], [96, 615], [85, 690],
    [106, 780], [127, 860], [125, 960, 1], [12, 966, 1], [5, 918], [0, 910],
  ])
  const arm = limb([[104, 424, 14], [112, 432, 26], ...ARM.slice(1)])
  // Outlines first, fills on top, so no seams show where limbs join the torso.
  const parts = (paint) => both(paint(arm, skin) + paint(hand, '#b0745a') + paint(foot, '#b57a5c')) + paint(torso, skin)
  return (
    parts((d) => `<path d="${d}" fill="none" ${edge.replace('"3"', '"6"')}/>`) +
    parts((d, fill) => `<path d="${d}" fill="${fill}"/>`) +
    `<path d="${lineNeck()}" fill="#a96f53"/>` +
    both(line([[24, 408], [60, 414], [96, 420]], 4, '#8d5840', 0.6) + line([[50, 1228], [64, 1240], [80, 1230]], 4, '#8d5840', 0.5)) +
    `<path d="${base}" fill="url(#base)" stroke="#a9a7a3" stroke-width="3"/>` +
    lines([[[-40, 604], [-60, 612]], [[40, 604], [60, 612]]], 3, '#a9a7a3')
  )
}
const lineNeck = () => sym([[0, 300], [30, 300, 1], [30, 372, 1], [40, 390], [0, 396]])

function head() {
  const face = sym([[0, 118], [58, 132], [81, 190], [79, 242], [61, 290], [28, 322], [0, 329]])
  const eye = (s) => {
    const x = CX + s * 36
    return `<path d="M${x - 19} 226Q${x} 205 ${x + 19} 226Q${x} 238 ${x - 19} 226Z" fill="#fff"/><circle cx="${x}" cy="223" r="9.5" fill="#33241f"/><circle cx="${x - 3}" cy="219" r="3" fill="#fff"/><path d="M${x - 21} 227Q${x} 202 ${x + 21} 226l${s * 6} -7" fill="none" stroke="#271b18" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  const cap = curve([[500, 74], [566, 88], [606, 140], [612, 215], [604, 285], [590, 330], [566, 336], [578, 280], [578, 215], [560, 168], [520, 140], [468, 122], [456, 160], [432, 190], [421, 232], [424, 290], [436, 336], [410, 330], [396, 285], [388, 215], [394, 140], [434, 88]], true)
  return (
    both(`<ellipse cx="581" cy="238" rx="11" ry="20" fill="#a96f53" stroke="#7f4c37" stroke-width="3"/>`) +
    `<path d="${sym([[0, 296], [30, 300, 1], [28, 352], [0, 366]])}" fill="#8d5840" opacity=".55"/>` +
    `<path d="${face}" fill="url(#skin)" stroke="#7f4c37" stroke-width="3"/>` +
    both('<ellipse cx="546" cy="262" rx="17" ry="11" fill="#c4634f" opacity=".32"/>') +
    eye(-1) + eye(1) +
    `<path d="M444 196q18 -13 38 -5M518 191q20 -8 38 5" fill="none" stroke="#33241f" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M503 236q8 20 3 25q-5 4 -11 0" fill="none" stroke="#8d5840" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M477 288q12 -9 23 -4q11 -5 23 4q-23 20 -46 0Z" fill="#8f3d38"/><path d="M477 288q23 7 46 0" fill="none" stroke="#65272a" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="${cap}" fill="url(#hair)" stroke="#1b1413" stroke-width="3"/>` +
    lines([[[-28, 118], [20, 104], [72, 146], [92, 220]], [[-40, 118], [-76, 146], [-92, 230]], [[-20, 100], [40, 92], [88, 140]]], 4, '#7a6158', 0.55)
  )
}

const hairBack = () =>
  `<path d="${sym([[0, 90], [96, 130], [116, 220], [118, 320], [100, 384], [60, 398], [0, 392]])}" fill="#1f1716" stroke="#1b1413" stroke-width="3"/>`

/* ---------- garment parts ---------- */

// A pair of sleeves: how far down the arm, half width at shoulder and cuff.
function sleeves(len, w0, w1, { cuff = 0, puff = 0, folds = true } = {}) {
  const steps = Math.max(3, Math.round(len * 6))
  const pts = [[100, 424, w0 * 0.72]]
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
  return both(s)
}

// Upper body: neckline points, then ease added to the figure down to the hem.
const trunk = (neck, { sh = 130, ease = 10, waist = ease, hem, hemW, dip = 8 }) =>
  sym([
    ...neck, [sh, 411, 1], [sh + 2, 450], [112 + ease, 506, 1], [110 + ease, 560], [97 + waist, 630], [87 + waist, 695],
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
const pants = ({ hip = 135, knee = [104, 30], hem = [92, 28], y = 1590, rise = 924 }) =>
  sym([...WAIST, [112, 775], [hip, 860], [(hip + knee[0]) / 2 + 6, 1040], [knee[0], 1240], [hem[0], y, 1], [hem[1], y, 1], [knee[1], 1240], [14, 1010], [5, rise + 8, 1], [0, rise, 1]])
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
const strap = (x0, x1, y1, w = 9) => both(line([[x0, 402], [x1, y1]], w + 4, '#777', 1) + line([[x0, 402], [x1, y1]], w, '#dcdcdc', 1))

/* ---------- shoes ---------- */

const shoe = (top, w, toe, y = 1722, spread = 0) =>
  curve([[554 - w * 0.72, top, 1], [558 + w * 0.72, top, 1], [560 + w * 0.8, (top + y) / 2], [564 + w + spread, y - 26], [560 + w * 0.8, y, 1], [560 - w * 0.8, y, 1], [556 - w - spread, y - 26], [553 - w * 0.8, (top + y) / 2]].map((p, i) => (toe && (i === 4 || i === 5) ? [p[0] + (i === 4 ? -toe : toe), p[1], 0] : p)), true)
const sole = (w, y, h, fill = '#f4f2ed') => both(`<rect x="${560 - w}" y="${y}" width="${w * 2}" height="${h}" rx="${h * 0.45}" fill="${fill}" stroke="#8a8780" stroke-width="3"/>`)
const laces = (ys) => both(lines(ys.map((y) => [[44, y], [60, y + 5], [76, y]]), 5, '#fbfaf6', 1))

/* ---------- every item: main is tinted, detail is not, back sits behind ---------- */

const ITEMS = {
  'boxy-tee': () => ({ main: sleeves(0.36, 45, 47, { folds: false }) + cloth(trunk(CREW, { sh: 136, ease: 14, waist: 34, hem: 800, hemW: 132 }), drape) + line([[-46, 402], [-30, 420], [0, 430], [30, 420], [46, 402]], 4) }),
  'baby-tee': () => ({ main: sleeves(0.2, 38, 38, { folds: false }) + cloth(trunk(CREW, { ease: 5, hem: 722, hemW: 98 }), drape) + line([[-46, 402], [-30, 420], [0, 430], [30, 420], [46, 402]], 4) }),
  'button-shirt': () => ({
    main: sleeves(0.97, 42, 26, { cuff: 5 }) + cloth(trunk([[0, 426, 1], [46, 384, 1]], { sh: 138, ease: 15, waist: 30, hem: 850, hemW: 136, dip: 26 }), drape + line([[-13, 430], [-13, 880]], 4) + line([[13, 430], [13, 880]], 4) + line([[44, 532], [92, 532], [92, 582], [68, 594], [44, 582], [44, 532]], 4)) + collar(),
    detail: buttons([480, 548, 616, 684, 752, 820]),
  }),
  'wrap-blouse': () => ({
    main: sleeves(0.94, 44, 30, { puff: 16, cuff: 3 }) + cloth(trunk(VEE, { sh: 126, ease: 8, waist: 8, hem: 778, hemW: 122 }), drape + lines([[[54, 392], [10, 510], [-60, 640], [-94, 690]], [[-20, 560], [-60, 640]], [[90, 600], [10, 650], [-80, 692]], [[96, 650], [10, 680], [-80, 698]]], 5)) + cloth(curve([[592, 690, 1], [612, 700], [636, 780], [618, 790], [600, 716]], true)),
  }),
  'crew-sweater': () => ({ main: sleeves(0.98, 50, 38, { puff: 6, cuff: -4 }) + cloth(trunk(CREW, { sh: 142, ease: 22, waist: 44, hem: 812, hemW: 128 }), drape + rib(780, 830, 150)) + line([[-140, 776], [0, 784], [140, 776]], 4) + cloth(sym([[0, 412], [32, 400], [46, 380, 1], [62, 388, 1], [44, 420], [0, 440]]), rib(376, 450, 60, 11)) }),
  turtleneck: () => ({ main: sleeves(0.98, 36, 23) + cloth(trunk([[0, 396], [48, 386, 1]], { ease: 5, hem: 800, hemW: 118 }), drape) + cloth(sym([[0, 322], [40, 318, 1], [44, 360], [52, 396, 1], [0, 408]]), rib(310, 412, 52, 10) + line([[-46, 360], [0, 368], [46, 360]], 4)) }),
  'ribbed-tank': () => ({ main: cloth(sym([...SCOOP, [92, 400, 1], [94, 460], [117, 514, 1], [112, 560], [99, 625], [90, 695], [108, 762, 1], [0, 770]]), rib(390, 790, 130, 14)) + line([[-108, 748], [0, 756], [108, 748]], 4) }),
  'silk-cami': () => ({ main: strap(70, 74, 480) + cloth(sym([[0, 516], [40, 492], [74, 466, 1], [98, 496], [118, 518, 1], [114, 565], [104, 630], [98, 695], [124, 790, 1], [0, 802]]), drape + lines([[[-40, 510], [0, 540], [40, 510]], [[-52, 520], [0, 566], [56, 520]]], 4)) }),

  'straight-jeans': () => ({ main: cloth(pants({ knee: [110, 26], hem: [104, 16], y: 1610 }), fly + both(line([[94, 740], [74, 776], [104, 790]], 4))) + band(), detail: both(lines([[[90, 742], [70, 780], [108, 794]], [[96, 1596], [24, 1596]]], 3, '#c08a45', 1)) + dot(0, 708, 7, '#c9a05a', 'stroke="#7d5c26" stroke-width="2"') }),
  'wide-jeans': () => ({ main: cloth(pants({ hip: 139, knee: [138, 12], hem: [166, 8], y: 1668 }), fly + both(lines([[[94, 740], [74, 776], [106, 790]], [[70, 1250], [84, 1450], [80, 1670]], [[118, 1300], [130, 1500], [134, 1670]]], 4))) + band(), detail: both(lines([[[90, 742], [70, 780], [110, 794]], [[158, 1652], [14, 1652]]], 3, '#c08a45', 1)) + dot(0, 708, 7, '#c9a05a', 'stroke="#7d5c26" stroke-width="2"') }),
  'pleated-trousers': () => ({ main: cloth(pants({ hip: 143, knee: [128, 16], hem: [120, 14], y: 1640 }), line([[3, 725], [3, 880]], 4) + both(lines([[[48, 724], [62, 900], [70, 1240], [68, 1640]], [[72, 724], [84, 800]], [[8, 940], [50, 910]]], 5))) + band(38) }),
  'slim-pants': () => ({ main: cloth(pants({ hip: 130, knee: [106, 26], hem: [92, 28], y: 1520 }), fly) + band(30) }),
  'mini-skirt': () => ({ main: cloth(skirt(158, 988), drape + lines([[[-60, 724], [-74, 1010]], [[60, 724], [74, 1010]]], 4)) + band(34) }),
  'pleated-midi': () => ({ main: cloth(skirt(226, 1370, { hip: 138, mid: [[180, 1090]] }), pleats(12, 720, 1370, 92, 222)) + band(30) }),
  'slip-skirt': () => ({ main: cloth(skirt(146, 1420, { hip: 134, mid: [[140, 1100]] }), lines([[[-60, 800], [-10, 1000], [60, 1180], [70, 1430]], [[70, 820], [90, 1100], [20, 1440]], [[-100, 1000], [-70, 1240], [-84, 1440]]], 6)) + band(16) }),
  'tailored-shorts': () => ({ main: cloth(sym([...WAIST, [112, 775], [141, 860], [154, 1060, 1], [13, 1066, 1], [6, 930, 1], [0, 922, 1]]), line([[3, 725], [3, 880]], 4) + both(lines([[[50, 724], [66, 860], [80, 1070]], [[8, 940], [50, 912]]], 5))) + band(34) }),

  'shift-mini': () => ({ main: cloth(dressTop(CREW, 124, [[116, 780], [142, 880]], 160, 1040, 18), drape + both(line([[70, 1050], [58, 900]], 5))) + line([[-46, 402], [-30, 420], [0, 430], [30, 420], [46, 402]], 4) }),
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
  cardigan: () => ({
    main: sleeves(0.98, 48, 36, { puff: 6, cuff: -3 }) + both(cloth(curve([[CX + 48, 386, 1], [CX + 140, 412, 1], [CX + 144, 456], [CX + 134, 518, 1], [CX + 130, 660], [CX + 138, 850, 1], [CX + 28, 860, 1], [CX + 28, 600], [CX + 40, 480]], true), lines([[[50, 392], [58, 480], [48, 600], [48, 860]], [[60, 730], [120, 724]], [[20, 818], [150, 810]]], 5) + `<g transform="translate(90 0)">${rib(824, 870, 50, 13)}</g>`)),
    back: cloth(sym([[0, 384], [50, 384, 1], [130, 420], [124, 660], [130, 840, 1], [0, 840]]), '', 'url(#inner)'),
    detail: buttons([610, 680, 750, 820], 38, 7),
  }),

  'low-sneakers': () => ({ main: both(cloth(shoe(1590, 34, 0), lines([[[36, 1700], [60, 1664], [84, 1700]], [[42, 1600], [44, 1664]], [[78, 1600], [76, 1664]]], 4))), detail: sole(37, 1706, 20) + laces([1616, 1634, 1652]) }),
  'chunky-sneakers': () => ({ main: both(cloth(shoe(1576, 42, 0, 1716, 4), lines([[[26, 1690], [60, 1650], [94, 1690]], [[38, 1590], [40, 1656]], [[82, 1590], [80, 1656]], [[22, 1666], [44, 1640]], [[98, 1666], [76, 1640]]], 5))), detail: sole(49, 1694, 40) + laces([1602, 1622, 1642]) + both(line([[14, 1718], [106, 1718]], 4, '#aaa69c', 1)) }),
  'ballet-flats': () => ({ main: both(cloth(curve([[526, 1650, 1], [540, 1676], [560, 1684], [580, 1676], [594, 1650, 1], [600, 1694], [584, 1722], [560, 1727], [536, 1722], [521, 1694]], true)) + `<path d="M560 1690q-22 -14 -20 2q2 10 20 0q18 10 20 0q2 -16 -20 -2Z" fill="#c8c8c8" stroke="#777" stroke-width="3"/>`) }),
  loafers: () => ({ main: both(cloth(curve([[524, 1624, 1], [545, 1640], [574, 1640], [594, 1624, 1], [602, 1690], [588, 1724, 1], [532, 1724, 1], [518, 1690]], true), lines([[[24, 1690], [40, 1658], [80, 1658], [96, 1690]]], 5)) + cloth(curve([[528, 1656, 1], [592, 1656, 1], [595, 1676, 1], [525, 1676, 1]], true))), detail: both(`<rect x="546" y="1660" width="28" height="12" rx="6" fill="none" stroke="#cfa75c" stroke-width="5"/>`) + sole(35, 1716, 13, '#2a2827') }),
  'pointed-heels': () => ({ main: both(`<path d="M552 1690h16l-3 62h-10Z" fill="#8a8a8a"/>` + cloth(curve([[527, 1640, 1], [538, 1668], [560, 1680], [582, 1668], [593, 1640, 1], [596, 1690], [578, 1728], [560, 1752, 1], [542, 1728], [524, 1690]], true))) }),
  'strappy-heels': () => ({ main: both(`<path d="M526 1712q34 30 68 0l-10 28q-24 14 -48 0Z" fill="#a8a8a8" stroke="#777" stroke-width="3"/>` + cloth(curve([[524, 1676, 1], [596, 1676, 1], [598, 1698, 1], [522, 1698, 1]], true)) + cloth(curve([[530, 1588, 1], [582, 1588, 1], [583, 1604, 1], [531, 1604, 1]], true)) + line([[56, 1604], [58, 1676]], 9, '#c4c4c4', 1)) }),
  'ankle-boots': () => ({ main: both(cloth(shoe(1490, 40, 6, 1722), lines([[[30, 1590], [56, 1600], [84, 1590]], [[34, 1612], [56, 1618]]], 5) + `<path d="M572 1490h22v84l-16 14Z" fill="#8f8f8f"/>`)), detail: sole(38, 1716, 18, '#2a2827') }),
  'knee-boots': () => ({ main: both(cloth(curve([[528, 1268, 1], [608, 1262, 1], [606, 1360], [588, 1560], [594, 1650], [600, 1696], [588, 1724, 1], [532, 1724, 1], [519, 1696], [530, 1650], [532, 1560], [522, 1360]], true), lines([[[34, 1580], [60, 1594], [86, 1580]], [[36, 1604], [58, 1612]], [[92, 1270], [90, 1400], [76, 1580]]], 5))), detail: sole(37, 1716, 18, '#2a2827') }),

  beret: () => ({ main: cloth(curve([[398, 150, 1], [376, 110], [402, 62], [480, 34], [570, 40], [632, 84], [636, 132], [604, 156, 1], [500, 124]], true), lines([[[-90, 120], [-20, 86], [80, 92], [124, 126]], [[-60, 70], [10, 56], [70, 66]]], 5)) + cloth(curve([[498, 36, 1], [502, 14], [512, 14], [510, 38, 1]], true)) }),
  'bucket-hat': () => ({ main: cloth(sym([[0, 38], [66, 42], [88, 66], [104, 142, 1], [0, 130]]), lines([[[-84, 70], [0, 80], [84, 70]]], 4)) + cloth(sym([[0, 122], [102, 134, 1], [146, 196], [136, 210], [70, 178], [0, 170]]), lines([[[-124, 176], [-50, 146], [0, 140], [50, 146], [124, 176]], [[-134, 192], [-50, 160], [0, 154], [50, 160], [134, 192]]], 3)) }),
  'ball-cap': () => ({ main: cloth(sym([[0, 44], [72, 60], [106, 118], [110, 164, 1], [0, 146]]), lines([[[0, 46], [0, 150]], [[-56, 56], [-68, 150]], [[56, 56], [68, 150]]], 4)) + cloth(sym([[0, 138], [84, 146, 1], [112, 176], [84, 190], [0, 178]]), lines([[[-88, 172], [0, 160], [88, 172]]], 4)) + dot(0, 44, 8, '#c8c8c8', 'stroke="#777" stroke-width="3"') }),
  'round-glasses': () => ({ main: both(dot(38, 226, 31, 'none', 'stroke="#d8d8d8" stroke-width="8"') + line([[69, 220], [88, 216]], 7, '#c4c4c4', 1)) + line([[-8, 220], [0, 214], [8, 220]], 7, '#d8d8d8', 1), detail: both(dot(38, 226, 27, '#dfe6ea', 'opacity=".28"')) + both(line([[24, 218], [34, 208]], 4, '#fff', 0.8)) }),
  'cat-sunglasses': () => ({ main: both(`<path d="${curve([[506, 212, 1], [550, 200], [588, 188, 1], [582, 236], [550, 254], [518, 244]], true)}" fill="#d4d4d4" stroke="#8a8a8a" stroke-width="3"/>`) + line([[-8, 214], [8, 214]], 9, '#d0d0d0', 1), detail: both(`<path d="${curve([[516, 218, 1], [550, 209], [576, 201, 1], [572, 232], [549, 245], [523, 237]], true)}" fill="#1c1c1e" opacity=".92"/>` + line([[28, 220], [44, 214]], 4, '#fff', 0.5)) }),
  'canvas-tote': () => ({ main: `<path d="${curve([[706, 1110, 1], [722, 1010], [748, 975], [776, 1010], [796, 1110, 1]])}" fill="none" stroke="#777" stroke-width="19"/><path d="${curve([[706, 1110, 1], [722, 1010], [748, 975], [776, 1010], [796, 1110, 1]])}" fill="none" stroke="#cfcfcf" stroke-width="13"/>` + cloth(curve([[656, 1100, 1], [846, 1100, 1], [860, 1320, 1], [642, 1320, 1]], true), lines([[[150, 1122], [352, 1122]], [[200, 1330], [212, 1250]], [[320, 1330], [306, 1270]]], 4)) }),
  'shoulder-bag': () => ({ main: `<path d="M622 414Q690 640 716 720" fill="none" stroke="#777" stroke-width="17"/><path d="M622 414Q690 640 716 720" fill="none" stroke="#d0d0d0" stroke-width="11"/>` + cloth(curve([[644, 716, 1], [786, 716, 1], [802, 800], [778, 842], [652, 842], [630, 800]], true)) + cloth(curve([[640, 712, 1], [790, 712, 1], [786, 768], [715, 792], [644, 768]], true)), detail: dot(215, 784, 10, '#d0a85c', 'stroke="#7d5c26" stroke-width="3"') }),
  'pearl-necklace': () => ({ main: Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI; const x = -Math.cos(a) * 47; const y = 386 + Math.sin(a) * 62; return dot(x, y, 8, '#d9d9d9', 'stroke="#8a8a8a" stroke-width="2"') + dot(x - 2.5, y - 2.5, 2.6, '#fff') }).join('') }),
  pendant: () => ({ main: line([[-42, 390], [-24, 452], [0, 492], [24, 452], [42, 390]], 5, '#c9c9c9', 1) + `<path d="M500 488l17 22l-17 30l-17 -30Z" fill="#dedede" stroke="#777" stroke-width="3"/><path d="M500 488l17 22h-34Z" fill="#f8f8f8"/>` }),
  'neck-scarf': () => ({ main: cloth(curve([[508, 420, 1], [560, 470], [588, 580], [548, 600], [512, 500]], true), lines([[[20, 440], [54, 590]]], 4)) + cloth(curve([[498, 420, 1], [470, 480], [458, 570], [500, 584], [516, 480]], true), lines([[[4, 440], [-18, 574]]], 4)) + cloth(sym([[0, 350], [44, 340, 1], [66, 380], [54, 414], [0, 432]]), lines([[[-56, 372], [0, 392], [56, 366]], [[-54, 394], [0, 412], [50, 392]]], 5)) + cloth(curve([[484, 402], [518, 398], [526, 428], [490, 436]], true)) }),
  'slim-belt': () => ({ main: cloth(sym([[0, 688], [94, 684, 1], [97, 710, 1], [0, 716]])), detail: '<rect x="480" y="680" width="40" height="42" rx="6" fill="none" stroke="#d0a85c" stroke-width="8"/><path d="M500 701h20" stroke="#d0a85c" stroke-width="6"/>' }),
  tights: () => ({ main: `<g opacity=".86">${both(`<path d="${curve([[504, 930, 1], [540, 880], [628, 868, 1], [625, 980], [598, 1220], [600, 1330], [576, 1580], [584, 1640], [596, 1690], [582, 1713], [553, 1713], [540, 1692], [540, 1580], [531, 1340], [535, 1225], [514, 1000]], true)}" fill="url(#cloth)" stroke="#777" stroke-width="3"/>`)}</g>` }),
}

/* ---------- fabric textures: 128 px repeating greys, 128 = no change ---------- */

function texture(fn) {
  const S = 128
  const buf = Buffer.alloc(S * S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) buf[y * S + x] = Math.max(0, Math.min(255, 128 + fn(x, y) * 127))
  return sharp(buf, { raw: { width: S, height: S, channels: 1 } }).png().toBuffer()
}
const hash = (x, y) => {
  const v = Math.sin((x & 127) * 127.1 + (y & 127) * 311.7) * 43758.5453
  return (v - Math.floor(v)) * 2 - 1
}
const soft = (x, y, c) => {
  const [i, j] = [Math.floor(x / c), Math.floor(y / c)]
  const [u, v] = [x / c - i, y / c - j].map((t) => t * t * (3 - 2 * t))
  const m = 128 / c
  const h = (a, b) => hash((a % m) + 3, (b % m) * 5 + 1)
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
}
const TAU = Math.PI * 2
const FABRICS = {
  cotton: (x, y) => hash(x, y) * 0.3 + soft(x, y, 4) * 0.2,
  linen: (x, y) => soft(x, y * 4, 4) * 0.45 + soft(x * 4, y, 4) * 0.45 + hash(x, y) * 0.15,
  denim: (x, y) => Math.sin(((x + y) / 8) * TAU) * 0.45 + soft(x * 2, y, 4) * 0.4 + hash(x, y) * 0.2,
  silk: (x, y) => soft(x, y, 32) * 0.25,
  wool: (x, y) => soft(x, y, 4) * 0.6 + soft(x, y, 8) * 0.4 + hash(x, y) * 0.2,
  knit: (x, y) => { const u = (x % 16) / 16; return Math.cos(((y + Math.abs(u - 0.5) * 20) / 16) * TAU) * 0.55 - (u < 0.1 || u > 0.9 ? 0.45 : 0) },
  leather: (x, y) => Math.abs(soft(x, y, 8)) * 0.9 - 0.3 + soft(x, y, 4) * 0.25,
}

/* ---------- write files ---------- */

let wrote = 0
let kept = 0
async function save(name, make) {
  const file = join(OUT, name)
  if (!FORCE && (await access(file).then(() => true, () => false))) return void kept++
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, await make())
  wrote++
}
const png = (inner) => () =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${DEFS}${inner}</svg>`)).png({ compressionLevel: 9 }).toBuffer()

await save('avatar/hair-back.png', png(hairBack()))
await save('avatar/body.png', png(body()))
await save('avatar/head.png', png(head()))
// Where a tucked-in top is erased: below the waist, between the arms.
await save('avatar/tuck-mask.png', png(`<path d="${sym([[0, 708, 1], [94, 708, 1], [112, 698], [127, 682], [133, 664, 1], [138, 664, 1], [148, 730, 1], [184, 900, 1], [184, 1100, 1], [0, 1100, 1]])}" fill="#000"/>`))
for (const [id, make] of Object.entries(ITEMS)) {
  const { main, detail, back } = make()
  await save(`items/${id}.png`, png(main))
  if (detail) await save(`items/${id}.detail.png`, png(detail))
  if (back) await save(`items/${id}.back.png`, png(back))
}
for (const [id, fn] of Object.entries(FABRICS)) await save(`fabrics/${id}.png`, () => texture(fn))
console.log(`Placeholder art: ${wrote} drawn, ${kept} existing files left alone.`)
