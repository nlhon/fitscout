// Body shapes. Every piece is drawn for one body. Another shape is that picture, made
// wider or narrower at each height: the body and all its clothes together, so that
// everything still fits. Faces, heights and the legs' inner sides stay as they are.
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
// bodies. The drawn body is the slim one (lean), but for its shoulders.
const SHAPES = {
  lean: {
    body: [[TOP, 0], [LOW, 0]],
    arm: [[TOP, 0], [LOW, 0]],
    far: [[TOP, 0], [420, 14], [440, 20], [470, 10], [520, 3], [560, 0], [LOW, 0]],
  },
  athletic: {
    body: [[TOP, 0], [440, 4], [520, 10], [600, 16], [780, 17], [940, 18], [1060, 22], [1220, 21], [1340, 18], [1430, 15], [1520, 16], [1610, 20], [1700, 18], [1820, 14], [1900, 11], [2000, 7], [LOW, 6]],
    arm: [[TOP, 0], [440, 5], [600, 16], [700, 15], [780, 18], [900, 20], [980, 24], [1060, 26], [1230, 26], [1330, 18], [1430, 15], [1610, 20], [1820, 14], [LOW, 6]],
    far: [[TOP, 0], [420, 15], [470, 24], [540, 30], [660, 35], [820, 37], [940, 33], [1060, 29], [1230, 26], [1330, 18], [1430, 15], [1610, 20], [1820, 14], [LOW, 6]],
  },
  broad: {
    body: [[TOP, 0], [440, 7], [520, 25], [600, 38], [660, 42], [780, 42], [860, 40], [980, 43], [1180, 42], [1300, 39], [1400, 31], [1460, 29], [1520, 30], [1610, 39], [1700, 36], [1820, 26], [1900, 18], [2000, 12], [LOW, 10]],
    arm: [[TOP, 0], [440, 9], [600, 36], [700, 39], [780, 42], [980, 44], [1060, 45], [1230, 45], [1330, 37], [1430, 29], [1610, 39], [1820, 26], [LOW, 10]],
    far: [[TOP, 0], [420, 16], [470, 33], [540, 44], [660, 51], [780, 54], [900, 54], [1060, 50], [1230, 46], [1330, 37], [1430, 29], [1610, 39], [1820, 26], [LOW, 10]],
  },
  full: {
    body: [[TOP, 0], [440, 8], [520, 28], [600, 46], [660, 58], [740, 72], [820, 82], [900, 80], [980, 74], [1100, 69], [1220, 61], [1340, 52], [1430, 43], [1520, 42], [1620, 47], [1700, 43], [1820, 32], [1900, 22], [2000, 14], [LOW, 11]],
    arm: [[TOP, 0], [440, 10], [600, 46], [700, 60], [820, 70], [940, 70], [1060, 65], [1230, 62], [1330, 52], [1430, 43], [1620, 47], [1820, 32], [LOW, 11]],
    far: [[TOP, 0], [420, 16], [470, 36], [540, 51], [660, 67], [740, 76], [820, 80], [940, 78], [1060, 70], [1230, 63], [1330, 52], [1430, 43], [1620, 47], [1820, 32], [LOW, 11]],
  },
}

// A full stomach also pushes waists and hems down: [height, how far], in front of him
// and not on his arms.
const FALLS = { full: [[590, 0], [710, 10], [884, 44], [948, 48], [1038, 38], [1156, 15], [1270, 0]] }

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
/** The shape as clothes show it. legs: whether long trousers cover them. over: 'jacket', 'coat' or nothing. */
export const inClothes = (id, legs, over) => (id ? [id, legs ? 'straight' : '', over ?? ''].join(' ') : id)
const made = new Map()
function shapeOf(id) {
  const [name, fall, over] = (id ?? '').split(' ')
  if (!SHAPES[name]) return null
  if (!made.has(id)) {
    const was = ['body', 'arm', 'far'].map((k) => curve(HIM[k]))
    made.set(id, { fall: FALLS[name] && over !== 'coat' && curve([[TOP, 0], ...FALLS[name], [LOW, 0]]), inner: curve(HIM.inner), was, now: ['body', 'arm', 'far'].map((k, n) => {
      const more = curve(fall ? straight(SHAPES[name][k]) : SHAPES[name][k])
      const room = ROOMY[over]?.[n === 2 ? 1 : 0] ?? 1
      // Down the legs he is himself again.
      return more.map((v, i) => was[n][i] + v * (room + (1 - room) * Math.min(1, Math.max(0, (i + TOP - 1150) / 500))))
    }) })
  }
  return made.get(id)
}
// Goes from one list of distances to the other. Beyond the last one everything shifts.
function along(s, from, to, i, d) {
  let [a, b] = [s.inner[i], s.inner[i]]
  if (d <= a) return d
  for (let n = 0; n < 3; n++) {
    const [p, q] = [from[n][i], to[n][i]]
    if (d <= p) return b + ((d - a) * (q - b)) / (p - a)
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
  return MIDDLE + Math.sign(d) * along(s, ...(back ? [s.now, s.was] : [s.was, s.now]), i, Math.abs(d))
}
/** Where a place on the drawn body is on a body of this shape. */
export const onShape = (id, x, y) => moved(id, x, y, false)
/** And the other way around. */
export const offShape = (id, x, y) => moved(id, x, y, true)

// Lets the clothes over the stomach hang lower, in place.
function hang(ctx, s) {
  const [top, end, half] = [580, 1280, 260]
  const [w, h] = [half * 2, end - top]
  const from = ctx.getImageData(MIDDLE - half, top, w, h)
  const to = ctx.createImageData(w, h)
  const [src, out] = [from.data, to.data]
  for (let y = 0; y < h; y++) {
    const i = top + y - TOP
    const [edge, arm] = [s.was[0][i], s.was[1][i]]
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
  copy.drawImage(ctx.canvas, 0, TOP, w, end - TOP, 0, TOP, w, end - TOP)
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
      const inner = s.inner[i]
      for (const side of [-1, 1]) {
        let [a, b] = [0, 0] // the last distance, now and as drawn
        for (let n = 0; n < 5; n++) {
          const [c, d] = n === 0 ? [inner, inner] : n < 4 ? [s.now[n - 1][i], s.was[n - 1][i]] : [a + w, b + w]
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
}
