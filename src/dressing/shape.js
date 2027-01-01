// Body shapes. Every piece is drawn for one body. Another shape is that picture, made
// wider or narrower at each height: the body and all its clothes together, so that
// everything still fits. Waists hang a little lower, and the head sits as HEAD says.
import { CANVAS } from './catalog.js'

const TOP = 380 // above this line nothing changes
const LOW = 2120
const MIDDLE = 505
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
// Trousers fall straight from the hips, and do not follow the knees and calves.
const straight = (points) => points.filter(([y]) => y <= 1230 || y >= 1900)
// A coat or a jacket has room in it, so it grows less than he does: [body, arms].
const ROOMY = { jacket: [0.85, 0.7], coat: [0.62, 0.45] }
const EDGES = ['inner', 'body', 'arm', 'far']
/** The shape as clothes show it. legs: whether long trousers cover them. over: 'jacket', 'coat' or nothing. left: whether he looks to the left. */
export const inClothes = (id, legs, over, left) => (id ? [id, legs ? 'straight' : '', over ?? '', left ? 'left' : ''].join(' ') : id)
const made = new Map()
function shapeOf(id) {
  const [name, fall, over] = (id ?? '').split(' ')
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
  if (!id) return { w: 1, h: 1, x: 0, y: 0 }
  const [[a, b, w], [c, d]] = [HEAD[1], HEAD[2]]
  const h = (d - b) / (c - a)
  return { w, h, x: MIDDLE * (1 - w) + seat(id, a, 0)[2], y: b - a * h - lift(id) }
}
/** Where a place on the drawn body is on a body of this shape. */
export function onShape(id, x, y) {
  if (!id || y >= NECK) return [moved(id, x, y, false), raised(id, y)]
  const [to, wide, aside] = seat(id, y, 0)
  return [moved(id, MIDDLE + (x - MIDDLE) * wide + aside, to, false), to - lift(id)]
}
/** And the other way around. */
export function offShape(id, x, y) {
  y = lowered(id, y)
  x = moved(id, x, y, true)
  if (!id || y >= NECK) return [x, y]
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
  seated(copy, id)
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
      // Between two distances the picture is stretched evenly.
      for (const side of [-1, 1]) {
        let [a, b] = [0, 0] // the last distance, now and as drawn
        for (let n = 0; n < 5; n++) {
          const [c, d] = n < 4 ? [s.now[n][i], s.was[n][i]] : [a + w, b + w]
          const step = c > a ? (d - b) / (c - a) : 1
          const stop = Math.min(c, side < 0 ? MIDDLE : w - MIDDLE - 1)
          for (let q = n ? Math.floor(a) + 1 : side < 0 ? 1 : 0; q <= stop; q++) {
            const at = MIDDLE + side * (b + (q - a) * step)
            const left = Math.floor(at)
            if (left < first - 1 || left > last || left < 0 || left >= w - 1) continue
            const p = line + left
            const to32 = line + MIDDLE + side * q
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
    }
    if (any) ctx.putImageData(to, 0, top)
  }
  if (lift(id)) grown(ctx, lift(id), end)
}
