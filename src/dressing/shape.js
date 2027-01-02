// Body shapes. Every piece is drawn for one body. Another shape is that picture, made
// wider or narrower at each height: the body and all its clothes together, so that
// everything still fits. Waists hang a little lower, and the head sits as HEAD says.
import { CANVAS } from './catalog.js'

const TOP = 380 // above this line nothing changes
const LOW = 2120
const MIDDLE = 505
const NECKLINE = 500 // the middle of her neck
// His body as it is drawn, as distances from its middle: [height, width].
const HIM = {
  inner: [[1140, 0], [1180, 9], [1220, 17], [1260, 22], [1300, 29], [1340, 35], [1400, 43], [1460, 54], [1520, 61], [1640, 61], [1700, 72], [1760, 82], [1820, 87], [LOW, 88]],
  body: [[TOP, 78], [440, 92], [520, 130], [600, 148], [660, 150], [700, 138], [740, 130], [780, 127], [820, 131], [860, 138], [900, 148], [940, 159], [980, 169], [1020, 176], [1100, 181], [1180, 180], [1220, 170], [1300, 161], [1400, 152], [1460, 156], [1520, 169], [1580, 179], [1640, 177], [1700, 170], [1760, 162], [1820, 156], [1900, 151], [1960, 159], [2040, 173], [LOW, 192]],
  arm: [[TOP, 84], [440, 100], [520, 138], [600, 154], [660, 156], [700, 162], [740, 173], [820, 182], [860, 185], [900, 194], [940, 205], [980, 217], [1020, 227], [1060, 230], [1240, 230], [LOW, 240]],
  far: [[TOP, 95], [420, 136], [440, 181], [470, 226], [500, 242], [620, 250], [700, 259], [780, 269], [820, 280], [900, 285], [1180, 281], [LOW, 290]],
}
// How much wider each shape is at those places, measured on the pictures of the four
// bodies. The drawn body is close to the slim one (lean).
const SHAPES = {
  lean: {
    inner: [[TOP, 0], [1160, 0], [1220, -2], [1300, -8], [1460, -8], [1520, -5], [1640, -8], [1820, -1], [2040, 0], [LOW, 0]],
    body: [[TOP, 0], [440, -6], [540, -2], [620, -6], [700, 5], [740, 5], [900, -7], [980, -7], [1220, 7], [1340, 7], [1400, 4], [1580, 9], [1760, 11], [1960, 8], [2040, 9], [LOW, 9]],
    arm: [[TOP, 0], [440, -6], [540, -2], [620, -7], [700, 1], [860, 1], [1220, -3], [1300, 8], [1400, 4], [1580, 9], [1760, 11], [1960, 8], [2040, 9], [LOW, 9]],
    far: [[TOP, 0], [420, 2], [440, 1], [470, 8], [540, 16], [660, 21], [980, 8], [1060, 6], [1100, 7], [1220, 1], [1300, 8], [1400, 4], [1580, 9], [1760, 11], [1960, 8], [2040, 9], [LOW, 9]],
  },
  athletic: {
    inner: [[TOP, 0], [1160, 0], [1220, -2], [1300, -8], [1460, -5], [1520, -1], [1640, -5], [1820, 5], [2040, 4], [LOW, 4]],
    body: [[TOP, 0], [440, -4], [540, 2], [620, -2], [700, 12], [740, 13], [940, -2], [1220, 24], [1300, 25], [1400, 19], [1460, 19], [1580, 25], [1700, 26], [1900, 17], [2040, 16], [LOW, 16]],
    arm: [[TOP, 0], [440, -4], [540, 2], [620, -2], [820, 13], [860, 13], [900, 9], [1020, 8], [1060, 5], [1220, 5], [1300, 25], [1400, 19], [1460, 19], [1580, 25], [1700, 26], [1900, 17], [2040, 16], [LOW, 16]],
    far: [[TOP, 0], [420, 6], [440, 6], [470, 16], [540, 31], [580, 36], [620, 37], [660, 43], [700, 45], [900, 38], [1060, 20], [1100, 20], [1220, 11], [1300, 25], [1400, 19], [1460, 19], [1580, 25], [1700, 26], [1900, 17], [2040, 16], [LOW, 16]],
  },
  broad: {
    inner: [[TOP, 0], [1160, 0], [1220, -2], [1300, -9], [1460, -4], [1520, 1], [1640, -5], [1700, -4], [1820, 4], [2040, 3], [LOW, 3]],
    body: [[TOP, 0], [440, 6], [500, 14], [620, 16], [700, 34], [740, 35], [860, 23], [940, 19], [1220, 44], [1300, 45], [1340, 41], [1400, 31], [1460, 29], [1640, 33], [1760, 29], [1900, 20], [2040, 18], [LOW, 18]],
    arm: [[TOP, 0], [440, 6], [500, 14], [620, 16], [700, 26], [820, 33], [860, 33], [900, 29], [1020, 26], [1060, 23], [1220, 23], [1300, 44], [1340, 41], [1400, 31], [1460, 29], [1640, 33], [1760, 29], [1900, 20], [2040, 18], [LOW, 18]],
    far: [[TOP, 0], [420, 28], [500, 52], [580, 64], [620, 66], [660, 72], [700, 75], [900, 64], [1060, 42], [1100, 42], [1160, 36], [1220, 33], [1300, 44], [1340, 41], [1400, 31], [1460, 29], [1640, 33], [1760, 29], [1900, 20], [2040, 18], [LOW, 18]],
  },
  full: {
    inner: [[TOP, 0], [1160, 0], [1340, -5], [1520, -1], [1700, -3], [1820, 1], [2040, 1], [LOW, 1]],
    body: [[TOP, 0], [440, 3], [620, 21], [660, 30], [700, 43], [740, 51], [820, 55], [860, 54], [940, 46], [980, 45], [1020, 48], [1220, 48], [1300, 45], [1400, 33], [1460, 31], [1640, 33], [1760, 29], [1900, 19], [2040, 17], [LOW, 17]],
    arm: [[TOP, 0], [440, 3], [660, 25], [700, 27], [740, 24], [780, 25], [860, 33], [940, 32], [1020, 36], [1220, 35], [1300, 54], [1340, 41], [1400, 33], [1460, 31], [1640, 33], [1760, 29], [1900, 19], [2040, 17], [LOW, 17]],
    far: [[TOP, 0], [420, 6], [440, 1], [470, 11], [500, 26], [580, 56], [700, 68], [740, 70], [860, 68], [900, 69], [1020, 62], [1060, 57], [1100, 57], [1220, 49], [1300, 54], [1340, 41], [1400, 33], [1460, 31], [1640, 33], [1760, 29], [1900, 19], [2040, 17], [LOW, 17]],
  },
}

// Her body as it is drawn, as distances from the middle of her neck. She stands with
// one hand on her hip, so the two sides differ. gap: between her legs, which closes.
// HERS: how much further out each line is on the other figures of the approved picture.
const HER = {
  outerLeft: [[TOP, -34], [440, -38], [480, -70], [500, -104], [530, -126], [580, -149], [630, -169], [680, -188], [730, -209], [780, -224], [830, -214], [880, -170], [930, -122], [980, -112], [1120, -110], [LOW, -110]],
  innerLeft: [[TOP, -33], [440, -36], [480, -60], [500, -85], [530, -108], [580, -112], [630, -128], [680, -149], [730, -172], [780, -188], [830, -173], [880, -134], [930, -101], [980, -98], [1120, -98], [LOW, -98]],
  left: [[TOP, -30], [440, -32], [480, -50], [500, -70], [530, -96], [580, -106], [630, -104], [680, -88], [730, -72], [780, -63], [830, -70], [880, -80], [930, -87], [980, -91], [1030, -90], [1080, -84], [1130, -77], [1180, -72], [1230, -67], [1280, -64], [1330, -58], [1380, -51], [1430, -43], [1480, -39], [1530, -41], [1580, -46], [1630, -50], [1680, -53], [1930, -53], [2030, -57], [2080, -62], [LOW, -40]],
  gapLeft: [[TOP, -4], [960, 20], [1030, 23], [1080, 19], [1180, 14], [1230, 10], [1330, 2], [1430, 2], [1480, 5], [1500, 6], [LOW, -14]],
  gapRight: [[TOP, 4], [960, 27], [1030, 30], [1080, 33], [1230, 33], [1280, 34], [1330, 31], [1380, 25], [1430, 17], [1480, 11], [1500, 9], [LOW, -12]],
  right: [[TOP, 24], [440, 23], [480, 26], [500, 50], [530, 80], [580, 92], [630, 95], [680, 85], [730, 73], [780, 68], [830, 90], [880, 118], [930, 140], [980, 145], [1030, 142], [1080, 134], [1130, 125], [1180, 118], [1230, 110], [1280, 104], [1330, 92], [1380, 77], [1430, 63], [1480, 54], [1530, 53], [1580, 50], [1630, 43], [1680, 37], [1730, 32], [1780, 26], [1830, 19], [1880, 13], [1930, 8], [2030, 1], [2080, 5], [LOW, 10]],
  innerRight: [[TOP, 28], [440, 30], [480, 50], [500, 76], [530, 92], [580, 100], [630, 111], [680, 122], [730, 129], [780, 136], [830, 145], [880, 154], [930, 164], [1000, 166], [1060, 166], [1110, 168], [LOW, 168]],
  outerRight: [[TOP, 32], [440, 36], [480, 72], [500, 104], [530, 122], [580, 137], [630, 149], [680, 157], [730, 164], [780, 172], [830, 178], [880, 184], [930, 190], [980, 197], [1030, 207], [1080, 207], [LOW, 207]],
}
const HERS = {
  soft: {
    outerLeft: [[TOP, 0], [420, 0], [440, -3], [460, -10], [500, -20], [540, -24], [660, -28], [700, -28], [820, -24], [860, -25], [940, -21], [1100, -21], [1140, -20], [1260, -15], [1420, -4], [1540, -6], [1620, -13], [1700, -14], [1780, -11], [1860, -3], [1980, 0], [LOW, 0]],
    innerLeft: [[TOP, 0], [420, 0], [440, -3], [460, -8], [500, -12], [540, -10], [620, -3], [700, -2], [780, -9], [900, -15], [980, -21], [1020, -21], [1100, -21], [1220, -18], [1420, -4], [1540, -6], [1620, -13], [1700, -14], [1780, -11], [1860, -3], [1980, 0], [LOW, 0]],
    left: [[TOP, 0], [420, 0], [440, -3], [460, -7], [500, -10], [540, -10], [700, -4], [780, -4], [820, -8], [900, -18], [980, -21], [1020, -21], [1100, -21], [1220, -18], [1420, -4], [1540, -6], [1620, -13], [1700, -14], [1780, -11], [1860, -3], [1980, 0], [LOW, 0]],
    gapLeft: [[TOP, 2], [420, 2], [480, 5], [500, 3], [540, 3], [700, 9], [780, 9], [820, 8], [900, 3], [940, 2], [1020, 4], [1180, 11], [1340, 14], [1500, 8], [1820, 9], [1900, 8], [LOW, 2]],
    gapRight: [[TOP, -2], [420, -2], [480, 1], [500, -1], [540, -1], [700, 5], [780, 6], [820, 4], [900, -1], [940, -1], [1180, 2], [1300, -1], [1500, 7], [1580, 6], [1700, 8], [1900, 7], [LOW, 1]],
    right: [[TOP, 0], [420, 0], [460, 7], [700, 15], [780, 15], [860, 19], [940, 22], [980, 25], [1060, 26], [1100, 29], [1180, 32], [1420, 19], [1540, 19], [1620, 23], [1700, 23], [1780, 18], [1860, 12], [1980, 6], [LOW, 3]],
    innerRight: [[TOP, 0], [420, 0], [460, 7], [740, 16], [820, 17], [980, 25], [1020, 29], [1060, 28], [1180, 32], [1420, 19], [1540, 19], [1620, 23], [1700, 23], [1780, 18], [1860, 12], [1980, 6], [LOW, 3]],
    outerRight: [[TOP, 0], [420, 0], [440, 3], [460, 10], [500, 22], [540, 30], [580, 34], [780, 34], [860, 36], [900, 36], [980, 31], [1020, 30], [1060, 32], [1100, 30], [1180, 32], [1420, 19], [1540, 19], [1620, 23], [1700, 23], [1780, 18], [1860, 12], [1980, 6], [LOW, 3]],
  },
  curvy: {
    outerLeft: [[TOP, 0], [420, 0], [440, -2], [500, -15], [580, -26], [700, -28], [820, -24], [860, -27], [900, -27], [940, -32], [980, -40], [1020, -41], [1100, -41], [1140, -39], [1300, -28], [1420, -13], [1540, -13], [1620, -19], [1740, -23], [1780, -20], [1860, -11], [1980, -3], [2060, 0], [LOW, 0]],
    innerLeft: [[TOP, 0], [420, 0], [460, -5], [500, -8], [540, -8], [620, -3], [660, -3], [700, -4], [860, -15], [900, -20], [980, -40], [1020, -41], [1100, -41], [1140, -39], [1300, -28], [1420, -13], [1540, -13], [1620, -19], [1740, -23], [1780, -20], [1860, -11], [1980, -3], [2060, 0], [LOW, 0]],
    left: [[TOP, 0], [420, 0], [460, -5], [500, -8], [540, -9], [780, -6], [820, -12], [860, -20], [980, -40], [1020, -41], [1100, -41], [1140, -39], [1300, -28], [1420, -13], [1540, -13], [1620, -19], [1740, -23], [1780, -20], [1860, -11], [1980, -3], [2060, 0], [LOW, 0]],
    gapLeft: [[TOP, 3], [540, 4], [700, 12], [780, 14], [900, 6], [980, 3], [1020, 4], [1100, 11], [1180, 15], [1260, 18], [1340, 20], [1380, 18], [1500, 9], [1620, 10], [1700, 12], [LOW, 2]],
    gapRight: [[TOP, -3], [540, -2], [700, 6], [780, 9], [900, 1], [980, -2], [1180, 1], [1300, -2], [1340, -1], [1500, 7], [1620, 7], [1700, 10], [LOW, 1]],
    right: [[TOP, 0], [440, 1], [700, 20], [780, 23], [820, 26], [900, 35], [980, 42], [1060, 46], [1100, 50], [1140, 51], [1180, 51], [1260, 48], [1300, 45], [1420, 32], [1500, 28], [1700, 32], [1740, 29], [1860, 14], [1940, 8], [LOW, 3]],
    innerRight: [[TOP, 0], [440, 1], [620, 14], [820, 22], [900, 30], [1020, 36], [1060, 34], [1100, 38], [1180, 51], [1300, 45], [1420, 32], [1500, 28], [1700, 32], [1740, 29], [1860, 14], [1940, 8], [LOW, 3]],
    outerRight: [[TOP, 0], [440, 1], [500, 13], [580, 33], [620, 35], [780, 37], [860, 43], [900, 43], [980, 37], [1060, 36], [1100, 38], [1180, 51], [1300, 45], [1420, 32], [1500, 28], [1700, 32], [1740, 29], [1860, 14], [1940, 8], [LOW, 3]],
  },
  rounded: {
    outerLeft: [[TOP, 0], [420, 0], [440, -3], [460, -11], [500, -24], [540, -35], [580, -44], [620, -49], [700, -56], [780, -53], [820, -52], [860, -56], [900, -54], [940, -56], [980, -63], [1060, -71], [1100, -71], [1180, -68], [1260, -59], [1420, -35], [1500, -28], [1580, -29], [1700, -38], [1740, -38], [1780, -36], [1820, -30], [1980, -13], [2060, -6], [LOW, -3]],
    innerLeft: [[TOP, 0], [420, 0], [440, -3], [460, -8], [500, -12], [540, -12], [580, -10], [620, -4], [660, -4], [700, -7], [780, -21], [860, -38], [900, -43], [980, -63], [1060, -71], [1100, -71], [1180, -68], [1260, -59], [1420, -35], [1500, -28], [1580, -29], [1700, -38], [1740, -38], [1780, -36], [1820, -30], [1980, -13], [2060, -6], [LOW, -3]],
    left: [[TOP, 0], [420, 0], [440, -3], [460, -8], [500, -12], [620, -19], [740, -15], [780, -15], [820, -23], [900, -49], [980, -63], [1060, -71], [1100, -71], [1180, -68], [1260, -59], [1420, -35], [1500, -28], [1580, -29], [1700, -38], [1740, -38], [1780, -36], [1820, -30], [1980, -13], [2060, -6], [LOW, -3]],
    gapLeft: [[TOP, 3], [440, 3], [480, 6], [500, 5], [540, 6], [620, 10], [780, 22], [820, 19], [900, 9], [980, 4], [1020, 5], [1100, 12], [1260, 22], [1340, 25], [1380, 25], [1420, 21], [1500, 15], [1540, 14], [1660, 18], [1820, 18], [1900, 15], [1980, 6], [LOW, 1]],
    gapRight: [[TOP, -3], [440, -3], [480, -1], [500, -2], [540, -1], [620, 4], [780, 16], [820, 13], [900, 3], [980, -2], [1100, -1], [1180, 1], [1300, 0], [1380, 5], [1420, 7], [1500, 13], [1540, 12], [1660, 16], [1780, 17], [1860, 15], [1900, 13], [1980, 4], [LOW, -1]],
    right: [[TOP, 0], [420, 0], [440, 2], [460, 6], [540, 15], [660, 31], [780, 42], [820, 46], [900, 61], [940, 66], [980, 68], [1100, 80], [1180, 85], [1220, 84], [1340, 74], [1380, 69], [1420, 62], [1500, 55], [1540, 52], [1660, 53], [1700, 53], [1740, 51], [1780, 47], [1900, 26], [1980, 10], [2020, 6], [LOW, 3]],
    innerRight: [[TOP, 0], [420, 0], [440, 2], [460, 6], [620, 24], [820, 37], [860, 43], [900, 53], [940, 57], [1020, 61], [1100, 60], [1140, 71], [1180, 85], [1220, 84], [1340, 74], [1380, 69], [1420, 62], [1500, 55], [1540, 52], [1660, 53], [1700, 53], [1740, 51], [1780, 47], [1900, 26], [1980, 10], [2020, 6], [LOW, 3]],
    outerRight: [[TOP, 0], [420, 0], [440, 2], [500, 16], [580, 44], [620, 51], [660, 55], [700, 58], [780, 59], [900, 66], [980, 59], [1020, 58], [1060, 60], [1100, 64], [1140, 73], [1180, 85], [1220, 84], [1340, 74], [1380, 69], [1420, 62], [1500, 55], [1540, 52], [1660, 53], [1700, 53], [1740, 51], [1780, 47], [1900, 26], [1980, 10], [2020, 6], [LOW, 3]],
  },
}
// (end of her body)

// Waists and hems are lower than drawn, most of all over a full stomach: [height, how
// far], in front of him and not on his arms.
const FALLS = {
  lean: [[590, 0], [700, 3], [780, 10], [860, 20], [935, 28], [1040, 27], [1100, 22], [1156, 14], [1213, 4], [1270, 0]],
  athletic: [[590, 0], [700, 4], [780, 13], [860, 25], [944, 35], [1040, 33], [1100, 28], [1156, 18], [1213, 5], [1270, 0]],
  broad: [[590, 0], [700, 5], [780, 14], [860, 29], [950, 40], [1040, 38], [1100, 32], [1156, 20], [1213, 6], [1270, 0]],
  full: [[590, 0], [700, 9], [780, 27], [860, 55], [995, 76], [1060, 72], [1100, 61], [1156, 38], [1213, 11], [1270, 0]],
}

// A list of [height, width] as one width for every line, without corners.
function curve(points) {
  const at = (y) => {
    const i = points.findIndex((p) => p[0] >= y)
    if (i < 1) return points.at(i)[1]
    const [[a, v], [b, w]] = [points[i - 1], points[i]]
    return v + ((w - v) * (y - a)) / (b - a)
  }
  return Float32Array.from({ length: LOW - TOP }, (_, i) => {
    let sum = 0
    for (let d = -18; d <= 18; d += 6) sum += at(Math.max(TOP, TOP + i + d))
    return sum / 7
  })
}
// Trousers and long skirts fall straight from the hips, and do not follow the knees and calves.
const straight = (points) => points.filter(([y]) => y <= 1230 || y >= 1900)
// A coat or a jacket has room in it, so it grows less than he does: [body, arms].
const ROOMY = { jacket: [0.85, 0.7], coat: [0.62, 0.45] }
const EDGES = ['inner', 'body', 'arm', 'far']
/** The shape as clothes show it. legs: what covers them, 'trousers' or a long 'skirt', if anything does. over: 'jacket', 'coat' or nothing. left: whether he looks to the left. */
export const inClothes = (id, legs, over, left) => (SHAPES[id] || HERS[id] ? [id, legs || '', over ?? '', left ? 'left' : ''].join(' ') : null)
const made = new Map()
const hers = (id) => Object.hasOwn(HERS, (id ?? '').split(' ')[0])
/** One of her shapes: the same as his, with a line for every edge from left to right. */
function herShape(id) {
  const [name, fall, over] = id.split(' ')
  const keys = Object.keys(HER)
  const was = keys.map((k) => curve(HER[k]))
  const more = Object.fromEntries(keys.map((k) => [k, curve(fall ? straight(HERS[name][k]) : HERS[name][k])]))
  // Under a skirt there are no two legs, and below her wrist it grows with her hips.
  if (fall === 'skirt') {
    for (const k of ['innerRight', 'outerRight']) more[k] = more[k].map((v, i) => v + (more.right[i] - v) * Math.min(1, Math.max(0, (i + TOP - 930) / 90)))
    const [l, r] = [was[keys.indexOf('left')], was[keys.indexOf('right')]]
    for (const k of ['gapLeft', 'gapRight']) more[k] = was[keys.indexOf(k)].map((v, i) => more.left[i] + ((v - l[i]) / (r[i] - l[i])) * (more.right[i] - more.left[i]))
  }
  const now = keys.map((k, n) => more[k].map((v, i) => {
    const room = ROOMY[over]?.[k.startsWith('inner') || k.startsWith('outer') ? 1 : 0] ?? 1
    return was[n][i] + v * (room + (1 - room) * Math.min(1, Math.max(0, (i + TOP - 1150) / 500)))
  }))
  return { was, now, knots: { was, now } }
}
function shapeOf(id) {
  const [name, fall, over] = (id ?? '').split(' ')
  if (hers(id)) return made.get(id) ?? made.set(id, herShape(id)).get(id)
  if (!SHAPES[name]) return null
  if (!made.has(id)) {
    const down = over !== 'coat' && curve([[TOP, 0], ...FALLS[name].map(([y, d]) => [y, d * (over ? 0.6 : 1)]), [LOW, 0]])
    const drawn = EDGES.map((k) => curve(HIM[k]))
    // What hangs lower takes its width along.
    const was = drawn.map((v, n) => (down && n === 1 ? v.map((_, i) => v[Math.max(0, Math.round(i - down[i]))]) : v))
    made.set(id, { fall: down, was, now: EDGES.map((k, n) => {
      const more = curve(fall ? straight(SHAPES[name][k]) : SHAPES[name][k])
      const room = ROOMY[over]?.[n === 3 ? 1 : 0] ?? 1
      // Down the legs he is himself again.
      return more.map((v, i) => drawn[n][i] + v * (room + (1 - room) * Math.min(1, Math.max(0, (i + TOP - 1150) / 500))))
    }) })
  }
  return made.get(id)
}
// Goes from one list of distances to the other. Beyond the last one everything shifts.
function along(from, to, i, d) {
  let [a, b] = [0, 0]
  for (let n = 0; n < 4; n++) {
    const [p, q] = [from[n][i], to[n][i]]
    if (d <= p) return p > a ? b + ((d - a) * (q - b)) / (p - a) : b
    a = p
    b = q
  }
  return b + d - a
}
const moved = (id, x, y, back) => {
  const s = shapeOf(id)
  if (!s || y < TOP) return x
  const i = Math.min(LOW - TOP - 1, Math.round(y - TOP))
  if (s.knots) {
    const [from, to] = back ? [s.now, s.was] : [s.was, s.now]
    const d = x - NECKLINE
    const n = from.findIndex((v) => d <= v[i])
    if (n < 1) { const k = n ? from.length - 1 : 0; return x + to[k][i] - from[k][i] }
    const [a, b, c, e] = [from[n - 1][i], from[n][i], to[n - 1][i], to[n][i]]
    return NECKLINE + (b > a ? c + ((d - a) * (e - c)) / (b - a) : e)
  }
  const d = x - MIDDLE
  return MIDDLE + Math.sign(d) * along(...(back ? [s.now, s.was] : [s.was, s.now]), i, Math.abs(d))
}
// The head sits over the middle of his shoulders, a little lower and larger than drawn,
// on a wider neck: [height drawn, height now, how much wider, how far aside].
// Of a man who looks to the left it goes to the other side.
const HEAD = [[0, -4, 1.05, -15], [80, 80, 1.05, -15], [350, 364, 1.05, -15], [368, 380, 1.09, -9], [400, 409, 1.05, -6], [460, 463, 1, 0], [500, 500, 1, 0]]
const NECK = 500 // below this line the head changes nothing
// At a height, counted as now (1) or as drawn (0): the other height, how much wider, how far aside.
function seat(id, y, by = 1) {
  const side = id.endsWith('left') ? -1 : 1
  const i = Math.max(1, HEAD.findIndex((p) => p[by] >= y))
  const [p, q] = [HEAD[i - 1], HEAD[i]]
  const t = (y - p[by]) / (q[by] - p[by])
  return [1 - by, 2, 3].map((k) => (p[k] + (q[k] - p[k]) * t) * (k === 3 ? side : 1))
}
// The two widest shapes are taller, by so much, with longer legs. Hands are above the legs' stretch.
const TALLER = { broad: 26, full: 26 }
const LEGS = [1290, 1900]
const lift = (id) => TALLER[id?.split(' ')[0]] ?? 0
// Everything above the legs goes up, and the legs grow.
function grown(ctx, up, end) {
  const { w } = CANVAS
  const [top, low] = LEGS
  spare ??= Object.assign(document.createElement('canvas'), { width: w, height: CANVAS.h }).getContext('2d')
  spare.clearRect(0, 0, w, CANVAS.h)
  spare.drawImage(ctx.canvas, 0, 0)
  ctx.clearRect(0, 0, w, Math.min(end, low))
  ctx.drawImage(spare.canvas, 0, up, w, top - up, 0, 0, w, top - up)
  if (end > top) ctx.drawImage(spare.canvas, 0, top, w, low - top, 0, top - up, w, low - top + up)
}
let spare
const raised = (id, y) => y - lift(id) * Math.min(1, Math.max(0, (LEGS[1] - y) / (LEGS[1] - LEGS[0])))
const lowered = (id, y) => { const [up, [top, low]] = [lift(id), LEGS]; return y <= top - up ? y + up : y >= low ? y : low - ((low - y) * (low - top)) / (low - top + up) }
/** How a face goes from where it was painted to where it is: times w and h, then plus x and y. */
export function facePlace(id) {
  if (!id || hers(id)) return { w: 1, h: 1, x: 0, y: 0 }
  const [[a, b, w], [c, d]] = [HEAD[1], HEAD[2]]
  const h = (d - b) / (c - a)
  return { w, h, x: MIDDLE * (1 - w) + seat(id, a, 0)[2], y: b - a * h - lift(id) }
}
/** Where a place on the drawn body is on a body of this shape. */
export function onShape(id, x, y) {
  if (!id || hers(id) || y >= NECK) return [moved(id, x, y, false), raised(id, y)]
  const [to, wide, aside] = seat(id, y, 0)
  return [moved(id, MIDDLE + (x - MIDDLE) * wide + aside, to, false), to - lift(id)]
}
/** And the other way around. */
export function offShape(id, x, y) {
  y = lowered(id, y)
  x = moved(id, x, y, true)
  if (!id || hers(id) || y >= NECK) return [x, y]
  const [to, wide, aside] = seat(id, y)
  return [MIDDLE + (x - MIDDLE - aside) / wide, to]
}

// Puts the head, and what is on it, in its place.
function seated(ctx, id) {
  const { w } = CANVAS
  const from = ctx.getImageData(0, 0, w, NECK)
  const to = ctx.createImageData(w, NECK)
  const [src, out] = [from.data, to.data]
  const solid = new Uint32Array(src.buffer)
  const span = Array.from({ length: NECK }, (_, y) => {
    let [a, b] = [y * w, y * w + w - 1]
    while (a <= b && !solid[a]) a++
    while (b >= a && !solid[b]) b--
    return [a - y * w, b - y * w]
  })
  for (let y = 0; y < NECK; y++) {
    const [at, wide, aside] = seat(id, y)
    const row = Math.min(NECK - 1, Math.max(0, Math.floor(at)))
    const next = Math.min(NECK - 1, row + 1)
    const g = Math.max(0, at - row)
    const first = Math.min(span[row][0], span[next][0]) - 1
    const last = Math.max(span[row][1], span[next][1]) + 1
    const place = (x) => MIDDLE + (x - MIDDLE) * wide + aside
    for (let x = Math.max(0, Math.floor(place(first))); x <= Math.min(w - 1, Math.ceil(place(last))); x++) {
      const u = MIDDLE + (x - MIDDLE - aside) / wide
      const left = Math.floor(u)
      if (left < 0 || left >= w - 1) continue
      const f = u - left
      const [p, q] = [(row * w + left) * 4, (next * w + left) * 4]
      const [a, b, c, d] = [src[p + 3] * (1 - f) * (1 - g), src[p + 7] * f * (1 - g), src[q + 3] * (1 - f) * g, src[q + 7] * f * g]
      const sum = a + b + c + d
      if (!sum) continue
      const o = (y * w + x) * 4
      for (let k = 0; k < 3; k++) out[o + k] = (src[p + k] * a + src[p + 4 + k] * b + src[q + k] * c + src[q + 4 + k] * d) / sum
      out[o + 3] = sum
    }
  }
  ctx.putImageData(to, 0, 0)
}

// Lets the clothes over the stomach hang lower, in place.
function hang(ctx, s) {
  const [top, end, half] = [580, 1280, 260]
  const [w, h] = [half * 2, end - top]
  const from = ctx.getImageData(MIDDLE - half, top, w, h)
  const to = ctx.createImageData(w, h)
  const [src, out] = [from.data, to.data]
  for (let y = 0; y < h; y++) {
    const i = top + y - TOP
    const [edge, arm] = [s.was[1][i], s.was[2][i]]
    for (let x = 0; x < w; x++) {
      const t = Math.min(1, Math.max(0, (Math.abs(x - half) - edge) / (arm - edge)))
      const at = Math.max(0, y - s.fall[i] * (1 - t * t * (3 - 2 * t)))
      const row = Math.floor(at)
      const f = at - row
      const p = (row * w + x) * 4
      const q = f && row < h - 1 ? p + w * 4 : p
      const [a, b] = [src[p + 3] * (1 - f), src[q + 3] * f]
      if (!(a + b)) continue
      const o = (y * w + x) * 4
      for (let k = 0; k < 3; k++) out[o + k] = (src[p + k] * a + src[q + k] * b) / (a + b)
      out[o + 3] = a + b
    }
  }
  ctx.putImageData(to, MIDDLE - half, top)
}

const BAND = 200
let copy // the picture where it can be read quickly, over and over
/** Gives the picture on a canvas another shape, down to a line. */
export function reshape(ctx, id, end = CANVAS.h) {
  const s = shapeOf(id)
  if (!s) return
  const { w } = CANVAS
  copy ??= Object.assign(document.createElement('canvas'), { width: w, height: CANVAS.h }).getContext('2d', { willReadFrequently: true })
  copy.clearRect(0, 0, w, end)
  copy.drawImage(ctx.canvas, 0, 0, w, end, 0, 0, w, end)
  if (!s.knots) seated(copy, id)
  ctx.putImageData(copy.getImageData(0, 0, w, TOP), 0, 0)
  if (s.fall && end > 1280) hang(copy, s)
  for (let top = TOP; top < end; top += BAND) {
    const h = Math.min(BAND, end - top)
    const from = copy.getImageData(0, top, w, h)
    const to = copy.createImageData(w, h)
    const [src, out] = [from.data, to.data]
    const [src32, out32] = [new Uint32Array(src.buffer), new Uint32Array(out.buffer)]
    let any = false
    for (let y = 0; y < h; y++) {
      const i = Math.min(LOW - TOP - 1, top + y - TOP)
      const line = y * w
      let [first, last] = [0, w - 1]
      while (first < w && !src32[line + first]) first++
      if (first === w) continue
      while (!src32[line + last]) last--
      any = true
      // Between two lines the picture is stretched evenly, and beyond the last it only moves.
      const edges = s.knots ? s.now.length : 8
      let [a, b] = [0, 0] // the last line, now and as drawn
      for (let n = 0; n <= edges; n++) {
        let [c, d] = [w, 0]
        if (n < edges) {
          if (s.knots) [c, d] = [NECKLINE + s.now[n][i], NECKLINE + s.was[n][i]]
          else { const [k, side] = n < 4 ? [3 - n, -1] : [n - 4, 1]; [c, d] = [MIDDLE + side * s.now[k][i], MIDDLE + side * s.was[k][i]] }
        }
        const step = n && n < edges && c > a ? (d - b) / (c - a) : 1
        if (!n) [a, b] = [0, d - c]
        const stop = n < edges ? Math.min(c, w - 1) : w - 1
        for (let x = n ? Math.max(0, Math.floor(a) + 1) : 0; x <= stop; x++) {
          const at = b + (x - a) * step
          const left = Math.floor(at)
          if (left < first - 1 || left > last || left < 0 || left >= w - 1) continue
          const p = line + left
          const to32 = line + x
          const f = at - left
          const one = src32[p]
          if (one === src32[p + 1] || f < 0.004) { out32[to32] = one; continue }
          // Between two pixels, each counting as much as it is there.
          const u = p * 4
          const v = to32 * 4
          const g = src[u + 3] * (1 - f)
          const k = src[u + 7] * f
          const sum = g + k
          out[v] = (src[u] * g + src[u + 4] * k) / sum
          out[v + 1] = (src[u + 1] * g + src[u + 5] * k) / sum
          out[v + 2] = (src[u + 2] * g + src[u + 6] * k) / sum
          out[v + 3] = sum
        }
        ;[a, b] = [c, d]
      }
    }
    if (any) ctx.putImageData(to, 0, top)
  }
  if (lift(id)) grown(ctx, lift(id), end)
}
