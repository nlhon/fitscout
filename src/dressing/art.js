// Loads the PNG slots and tints them. One grey drawing gives every color.
import { bodyOf, CANVAS, CHARACTERS, DECOR, decorParts, DRAW_ORDER, FABRICS, FIGURE, HAIR, HAIR_COLORS, HEAD_SPOTS, HIS_HATS, isHim, wornOpen, ITEMS, ownPair, PRINTS, ROOM, SKINS } from './catalog.js'
import { rgb } from './color.js'
import { facePlace, inClothes, offShape, reshape } from './shape.js'

const ROOT = `${import.meta.env.BASE_URL}wardrobe/`
const NEUTRAL = 220 // this grey in a drawing becomes exactly the chosen color
// Pictures take a lot of memory, and a phone closes a page that takes too much. So
// only the latest ones are kept, and the others are read again when they are needed.
const files = new Map() // path -> { job, size }, the one used last at the end
const ROOM_FOR = 160e6 // bytes
let taken = 0

export function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

async function pixels(path) {
  const res = await fetch(`${ROOT}${path}.png`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const bmp = await createImageBitmap(await res.blob())
  const c = makeCanvas(bmp.width, bmp.height)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bmp, 0, 0)
  bmp.close()
  return ctx.getImageData(0, 0, c.width, c.height)
}

// A drawing cropped to its painted area: { x, y, w, h, data, canvas }.
// Any size will do: 1000 is always the width.
function crop(img, k = CANVAS.w / img.width) {
  // Looks for paint from each side inward, and stops at the first it finds.
  const { width, height, data } = img
  const row = (y) => { for (let p = y * width * 4 + 3, end = p + width * 4; p < end; p += 4) if (data[p] > 8) return true; return false }
  let [x0, y0, x1, y1] = [0, 0, width - 1, height - 1]
  while (y0 < height && !row(y0)) y0++
  if (y0 === height) return null
  while (!row(y1)) y1--
  const column = (x) => { for (let y = y0, p = (y0 * width + x) * 4 + 3; y <= y1; y++, p += width * 4) if (data[p] > 8) return true; return false }
  while (!column(x0)) x0++
  while (!column(x1)) x1--
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
  const canvas = makeCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.putImageData(img, -x0, -y0)
  return { x: x0 * k, y: y0 * k, w: w * k, h: h * k, data: ctx.getImageData(0, 0, w, h), canvas }
}

function load(path, read) {
  let file = files.get(path)
  if (file) files.delete(path)
  else {
    file = { size: 0 }
    file.job = pixels(path).then(read).then((art) => {
      // The parts of a room are the largest of all. The painted room is kept instead.
      if (path.startsWith('rooms/')) {
        files.delete(path)
        return art
      }
      // The pixels, the same on a canvas, and for clothes often once more in another color.
      const { data } = art ?? {}
      taken += file.size = data ? (data.data ? data.data.length * 3 : data.length) : 0
      for (const [old, { size }] of files) {
        if (taken <= ROOM_FOR) break
        if (!size || old === path) continue
        files.delete(old)
        taken -= size
      }
      return art
    }, (err) => {
      console.warn(`Art slot is empty or unreadable: public/wardrobe/${path}.png (${err.message})`)
      files.delete(path) // allow another try
      return null
    })
  }
  files.set(path, file)
  return file.job
}
// Browsing must not push out what is being worn: once a small picture is made, the
// large one goes, unless she has the piece on.
function letGo(ids) {
  for (const [path, { size }] of files) {
    if (!size || !path.startsWith('items/')) continue
    const id = path.slice(6).split('.')[0]
    if (!ids.includes(id) || had.has(id)) continue
    files.delete(path)
    taken -= size
  }
}
// The small pictures are made a few at a time, because each one first needs the large one.
const waiting = []
let busy = 0
function inTurn(work) {
  return new Promise((done, failed) => {
    waiting.push(() => work().then(done, failed).finally(() => { busy--; next() }))
    next()
  })
}
function next() {
  while (busy < 3 && waiting.length) { busy++; waiting.shift()() }
}
const drawing = (path) => load(path, crop)

/** All drawings for an item, or null if its main PNG is missing. */
export async function itemArt(item, open = false, him = false) {
  // A piece for everyone has drawings of its own for him.
  const his = him && item.his
  const file = `items/${item.id}${his ? '.him' : ''}${open ? '.open' : ''}`
  const [main, detail, back, cut, skin] = await Promise.all([
    drawing(file),
    item.detail ? drawing(`${file}.detail`) : null,
    (his ? item.slot !== 'top' : item.back || open) ? drawing(`${file}.back`) : null,
    (his ? item.slot !== 'vest' : item.cut) ? drawing(`${file}.cut`) : null,
    item.skin ? drawing(`items/${item.id}.skin`) : null,
    ...item.fabrics.filter((f) => FABRICS[f].texture).map((f) => load(`fabrics/${FABRICS[f].texture}`, (t) => t)),
  ])
  return main && { main, detail, back, cut, skin }
}

// Shoes have a second drawing, as a pair seen from the side. So have pieces of
// which only a part shows when they are worn, such as a belt.
async function pairArt(item) {
  const [main, detail] = await Promise.all([drawing(`items/${item.id}.pair`), item.detail ? drawing(`items/${item.id}.pair.detail`) : null, itemArt(item)])
  return main && { main, detail, back: null }
}

// How light falls on a drawing, worked out once at a quarter of its size. The
// shape is puffed up like a cushion and its folds pressed in, then lit from the
// upper left: lit is -1 to 1, and shine is where a glossy cloth catches light.
const STEP = 4
function relief(art) {
  if (art.relief) return art.relief
  const { width, height, data } = art.data
  const pad = 14 // so that the edges round off
  const [w, h] = [Math.ceil(width / STEP) + pad * 2, Math.ceil(height / STEP) + pad * 2]
  const [solid, grey] = [new Float32Array(w * h), new Float32Array(w * h)]
  for (let y = 0; y < height; y += STEP) for (let x = 0; x < width; x += STEP) {
    const [p, o] = [(y * width + x) * 4, (y / STEP + pad) * w + x / STEP + pad]
    solid[o] = data[p + 3] / 255
    grey[o] = solid[o] * Math.min(1, data[p] / NEUTRAL)
  }
  const blur = (from, r) => {
    let a = from
    for (let pass = 0; pass < 2; pass++) {
      const [b, c] = [new Float32Array(w * h), new Float32Array(w * h)]
      const n = 2 * r + 1
      for (let y = 0; y < h; y++) {
        let sum = 0
        for (let x = -r; x < w; x++) {
          sum += (x + r < w ? a[y * w + x + r] : 0) - (x - r - 1 >= 0 ? a[y * w + x - r - 1] : 0)
          if (x >= 0) b[y * w + x] = sum / n
        }
      }
      for (let x = 0; x < w; x++) {
        let sum = 0
        for (let y = -r; y < h; y++) {
          sum += (y + r < h ? b[(y + r) * w + x] : 0) - (y - r - 1 >= 0 ? b[(y - r - 1) * w + x] : 0)
          if (y >= 0) c[y * w + x] = sum / n
        }
      }
      a = c
    }
    return a
  }
  // Large pieces round off slowly, small ones at once.
  const [near, far, folds] = [blur(solid, 2), blur(solid, Math.min(12, Math.max(3, Math.round(Math.min(w, h) / 14)))), blur(grey, 2)]
  const high = near.map((v, i) => v * 1.6 + far[i] * 7 + (v > 0.05 ? (folds[i] / v) * 4.2 : 0))
  const [lit, shine] = [new Float32Array(w * h), new Float32Array(w * h)]
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const o = y * w + x
    const [dx, dy] = [high[o + 1] - high[o - 1], high[o + w] - high[o - w]]
    const l = 1 / Math.hypot(dx, dy, 1)
    const facing = (dx * 0.5 + dy * 0.52 + 0.69) * l // the light comes from -0.5, -0.52, 0.69
    lit[o] = Math.max(-1, Math.min(1, (facing - 0.69) * 1.9))
    shine[o] = Math.max(0, (dx * 0.27 + dy * 0.28 + 0.92) * l) ** 26
  }
  return (art.relief = { w, pad, lit, shine })
}

function tint(art, look, texture, print, painted) {
  // A painted picture has its folds and light already, so it gets less of both.
  const cloth = FABRICS[look.fabric]
  const fabric = painted ? { ...cloth, contrast: 1, gloss: 1, volume: (cloth.volume ?? 0.3) * 0.35, shine: (cloth.shine ?? 0) * 0.3, grain: (cloth.grain ?? 0) * 0.5 } : cloth
  const color = rgb(look.color, look.shade)
  const [cool, sheen] = painted ? [[1, 1, 1], 10] : [[1.06, 1.03, 0.9], 46]
  const dark = 1 - (color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11) / 255
  // Look-up table: light on the cloth, 0 to 2 where 1 is the chosen color.
  const lut = new Uint8ClampedArray(512 * 3)
  for (let v = 0; v < 512; v++) {
    const t = v / 256
    for (let i = 0; i < 3; i++) {
      // Shadows are a little cooler than the cloth.
      const lit = t <= 1 ? color[i] * t ** cool[i] : color[i] + (255 - color[i]) * Math.min(1, (t - 1) * 1.6 * fabric.gloss)
      // A little sheen keeps folds visible on near-black clothes.
      lut[v * 3 + i] = lit + sheen * dark ** 3 * t ** 3
    }
  }
  // White marks would vanish on pale cloth, so those prints turn dark there.
  const swap = print && PRINTS[look.print].flip && dark < 0.3
  const { width, height, data } = art.data
  const out = new ImageData(width, height)
  const grain = texture ? fabric.grain / 128 : 0
  const { w, pad, lit, shine } = relief(art)
  const { volume = 0.3, shine: gloss = 0 } = fabric
  // The light along one row, a value for every fourth pixel.
  const [rowLit, rowShine] = [new Float32Array((width >> 2) + 2), new Float32Array((width >> 2) + 2)]
  for (let y = 0, p = 0; y < height; y++) {
    const row = texture ? (y % texture.height) * texture.width : 0
    const fy = y / STEP
    const down = fy % 1
    const from = ((fy | 0) + pad) * w + pad
    for (let i = 0; i < rowLit.length; i++) {
      const o = from + i
      rowLit[i] = (lit[o] + (lit[o + w] - lit[o]) * down) * volume
      if (gloss) rowShine[i] = (shine[o] + (shine[o + w] - shine[o]) * down) * gloss
    }
    for (let x = 0; x < width; x++, p += 4) {
      if (!data[p + 3]) continue
      const o = x >> 2
      const part = (x & 3) / 4
      const bent = rowLit[o] + (rowLit[o + 1] - rowLit[o]) * part
      let t = 1 + (data[p] / NEUTRAL - 1) * fabric.contrast + bent
      // Threads catch more light where the cloth faces it.
      if (grain) t += (texture.data[(row + (x % texture.width)) * 4] - 128) * grain * (1 + bent)
      t = Math.max(0, Math.min(1.99, t))
      const k = ((t * 256) | 0) * 3
      out.data[p] = lut[k]
      out.data[p + 1] = lut[k + 1]
      out.data[p + 2] = lut[k + 2]
      if (print) {
        const q = ((y % print.height) * print.width + (x % print.width)) * 4
        const cover = print.data[q + 3] / 255
        // The print takes the garment's folds and outlines too.
        const shade = Math.min(1, t)
        if (cover) for (let i = 0; i < 3; i++) out.data[p + i] += ((swap ? 45 : print.data[q + i]) * shade - out.data[p + i]) * cover
      }
      if (gloss) {
        const s = (rowShine[o] + (rowShine[o + 1] - rowShine[o]) * part) * (data[p] / 255)
        for (let i = 0; i < 3; i++) out.data[p + i] += (255 - out.data[p + i]) * s
      }
      out.data[p + 3] = data[p + 3] * (fabric.alpha ?? 1)
    }
  }
  const c = makeCanvas(width, height)
  c.getContext('2d').putImageData(out, 0, 0)
  return c
}

// The latest tinted canvases stay with the drawing, reused until the item's look changes.
async function dressed(item, look, onShelf = false, him = false) {
  const pair = onShelf && (item.slot === 'shoes' || item.whole) ? await pairArt(item) : null
  const art = pair ?? await itemArt(item, wornOpen(item, look), him)
  if (!art) return null
  const key = `${look.color}|${look.shade}|${look.fabric}|${look.print}`
  let hit = art.main.tinted
  if (hit?.key !== key) {
    const { texture } = FABRICS[look.fabric]
    const tex = texture ? await load(`fabrics/${texture}`, (t) => t) : null
    const print = look.print === 'plain' ? null : await load(`prints/${look.print}`, (t) => t)
    // As painted, it keeps the many colors of its picture.
    const plain = item.asPainted && look.color === item.color && look.shade === item.shade
    const main = plain ? art.main.canvas : tint(item.asPainted ? (art.main.greys ??= inGreys(art.main)) : art.main, look, tex, print, item.painted)
    hit = { key, art, main, back: art.back && tint(art.back, look, null, null, item.painted) }
    art.main.tinted = hit
  }
  return hit
}

const put = (ctx, canvas, a) => ctx.drawImage(canvas, a.x, a.y, a.w, a.h)

const EASE = 1.05 // a hat is a little wider than the head in it
const ROOF = 7 // and a little higher
// A man's hat closes around his head: it is as wide as he is there, comes down to his
// forehead in front and leans back over his ear.
function hatFit({ head: [front, back, top], glasses: [, eyes] }, { id, left }) {
  const { room, from, low, back: lean } = HIS_HATS[id]
  const way = front < back ? 1 : -1 // 1 looks to the left
  const wide = (Math.abs(back - front) * EASE) / (room[1] - room[0])
  const high = (eyes - low - top + ROOF) / (from[1] - from[0])
  return new DOMMatrix().translate((front + back) / 2, eyes - low).rotate(way * lean).scale(wide * (left ? way : 1), high).translate(-(room[0] + room[1]) / 2, -from[1])
}

// Where no hair can be: in the hat, and beside it above a curve that rounds off downward,
// so that big hair comes out from under the hat.
function aboveHat({ room: [l, r], from: [top, low], sides: [a, b] }) {
  const inside = Math.min(top + 100, low - 35)
  const path = new Path2D()
  path.moveTo(l - 160, 0)
  path.lineTo(l - 160, a + 170)
  path.lineTo(l - 110, a + 170)
  path.bezierCurveTo(l - 55, a + 15, l - 20, a - 12, l + 14, a - 14)
  path.lineTo(l + 14, inside)
  path.lineTo(r - 14, inside)
  path.lineTo(r - 14, b - 14)
  path.bezierCurveTo(r + 20, b - 12, r + 55, b + 15, r + 110, b + 170)
  path.lineTo(r + 160, b + 170)
  path.lineTo(r + 160, 0)
  path.closePath()
  return path
}

// Glasses and hats sit differently on each head. Null for everything else.
function headFit(who, item) {
  const { slot } = item
  const c = CHARACTERS.find((p) => p.id === who)
  if (c?.head && HIS_HATS[item.id]) return hatFit(c, item)
  const to = c?.[slot]
  const from = HEAD_SPOTS[slot]
  if (!to || !from) return null
  const [x, y, sx, sy, turn] = to
  return new DOMMatrix().translate(x, y).rotate((turn * 180) / Math.PI).scale(sx, sy).translate(-from[0], -from[1])
}

// A pair of earrings on one head: each hangs from its ear, and goes behind the
// cheek where that is in front. On a head that looks to the left they trade places.
const hung = new WeakMap()
const earsOf = (c, hair) => (hair === 'scarf' && c.earsScarf) || (hair === 'own' && c.earsOwn) || c.ears
function onEars(layer, item, who, hair) {
  const c = character(who)
  const spots = c && earsOf(c, hair)
  if (!layer || !spots) return null
  const kept = hung.get(layer.main)
  if (kept?.spots === spots) return kept
  const [x, y, w, h] = [300, 280, 400, 260]
  const canvas = makeCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const { main } = layer.art
  for (const [i, [to, down, cheek]] of spots.entries()) {
    const one = makeCanvas(w, h)
    const t = one.getContext('2d')
    t.translate(-x, -y)
    t.save()
    const from = c.turned ? 1 - i : i
    const [ex, ey] = item.ears[from]
    t.translate(to, down)
    if (c.turned) t.scale(-1, 1)
    t.translate(-ex, -ey)
    t.beginPath()
    t.rect(from ? 500 : 0, 0, 500, CANVAS.h)
    t.clip()
    put(t, layer.main, main)
    t.restore()
    if (cheek) {
      t.globalCompositeOperation = 'destination-out'
      const far = i ? 0 : CANVAS.w
      t.beginPath()
      for (const [px, py] of [...cheek, [far, cheek.at(-1)[1]], [far, cheek[0][1]]]) t.lineTo(px, py)
      t.fill()
    }
    ctx.drawImage(one, 0, 0)
  }
  const a = crop(Object.assign(ctx.getImageData(0, 0, w, h)), 1)
  const made = { spots, main: a.canvas, art: { main: { ...a, x: a.x + x, y: a.y + y } } }
  hung.set(layer.main, made)
  return made
}

/* ---------- hair ---------- */

const character = (id) => CHARACTERS.find((c) => c.id === id)

// Colors a grey picture. 190 is the color itself; ink lines stay soft on pale
// hair, and highlights stay low on dark hair.
function dye(data, width, height, color) {
  const light = (color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11) / 255
  const [low, high] = [0.42 * light ** 2, 0.1 + 0.35 * light]
  const out = new ImageData(width, height)
  for (let p = 0; p < data.length; p += 4) {
    if (!data[p + 3]) continue
    const v = data[p]
    for (let i = 0; i < 3; i++) out.data[p + i] = v < 190 ? color[i] * (low + ((1 - low) * v) / 190) : color[i] + ((255 - color[i]) * (v - 190) * high) / 65
    out.data[p + 3] = data[p + 3]
  }
  const c = makeCanvas(width, height)
  c.getContext('2d').putImageData(out, 0, 0)
  return c
}

// The bare skin that is painted with a piece, in the color of whoever wears it.
const fleshed = new Map()
function flesh(art, color) {
  const key = `${color}`
  let kept = fleshed.get(art)
  if (kept?.key !== key) fleshed.set(art, kept = { key, canvas: dye(art.data.data.map((v, i) => (i % 4 < 3 ? v * (190 / NEUTRAL) : v)), art.data.width, art.data.height, color) })
  return kept.canvas
}

// A hairstyle turned and shaped to one head: the far side is narrower.
function fitted(art, canvas, [cx, cy, left, right, tall, turn], size, turned = false) {
  const [w, h] = [CANVAS.w, 1200]
  const c = makeCanvas(w * size, h * size)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.scale(size, size)
  for (const [k, from, to] of [[left, 0, 501], [right, 500, 1000]]) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(turn)
    ctx.scale(k, tall)
    ctx.translate(-500, -300)
    ctx.beginPath()
    ctx.rect(from - (from ? 0 : 500), -500, to - from + 500, 3000)
    ctx.clip()
    if (turned) ctx.transform(-1, 0, 0, 1, 1000, 0)
    put(ctx, canvas, art)
    ctx.restore()
  }
  return { x: 0, y: 0, w, h, canvas: hanging(c, cy + 90, turn, size) }
}
// Below the jaw hair hangs straight down, however far the head is tilted.
function hanging(from, y0, turn, size) {
  if (Math.abs(turn) < 0.02) return from
  const c = makeCanvas(from.width, from.height)
  const ctx = c.getContext('2d')
  const strip = Math.max(1, Math.round(2 * size))
  ctx.drawImage(from, 0, 0, from.width, Math.round(y0 * size), 0, 0, from.width, Math.round(y0 * size))
  for (let y = Math.round(y0 * size); y < from.height; y += strip) {
    const down = y / size - y0
    // It bends over the first 160, and is upright from there.
    const bent = down < 160 ? (down * down) / 320 : down - 80
    ctx.drawImage(from, 0, y, from.width, strip, bent * Math.tan(turn) * size, y, from.width, strip)
  }
  return c
}

// Each value becomes the average of those around it.
function evened(map, width, height, reach) {
  for (const [step, last, size] of [[1, width, height], [width, height, width]]) {
    const out = new Float32Array(map.length)
    for (let line = 0; line < size; line++) {
      const start = line * (step === 1 ? width : 1)
      for (let i = 0; i < last; i++) {
        const [from, to] = [Math.max(0, i - reach), Math.min(last - 1, i + reach)]
        let sum = 0
        for (let j = from; j <= to; j++) sum += map[start + j * step]
        out[start + i * step] = sum / (to - from + 1)
      }
    }
    map = out
  }
  return map
}

// A face or body in another skin color. Shadows, lips and blush keep their
// difference from the skin; whites, eyes and gold are left alone.
const WARM = [0.82, 1.04, 1.18] // shadows on a man's skin stay warm
const tones = { full: new Map(), small: new Map() }
function toned(art, painted, skin, key, name, size) {
  if (!art || !skin) return art
  const kept = tones[size < 1 ? 'small' : 'full']
  const hit = kept.get(key)
  if (hit) return hit
  let { width, height, data } = art.data
  const canvas = makeCanvas(width * size, height * size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (size < 1) {
    ({ width, height } = canvas)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(art.canvas, 0, 0, width, height)
    data = ctx.getImageData(0, 0, width, height).data
  }
  const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
  const sat = (r, b) => (r - b) / Math.max(1, r)
  const hue = (r, g, b) => (r - g) / Math.max(1, r - b)
  const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)))
  const body = name !== 'face'
  const him = key.startsWith('him-')
  const cloth = (r, g, b) => him && body && hue(r, g, b) < 0.3 // his olive shorts are no skin, nor is his undershirt
  // A body's skin, or a man's face, as it was painted: the middle one of all skin-like colors.
  const found = [[], [], []]
  const step = 4 * (size < 1 ? 3 : 37)
  if (body || him) for (let p = 0; p < data.length; p += step)
    if (data[p + 3] > 200 && data[p] > data[p + 1] && data[p + 1] > data[p + 2] && sat(data[p], data[p + 2]) > (him ? 0.25 : 0.08) && !cloth(data[p], data[p + 1], data[p + 2])) for (let i = 0; i < 3; i++) found[i].push(data[p + i])
  const from = !found[0].length ? painted : found.map((list) => list.sort((a, b) => a - b)[list.length >> 1])
  const [base, own, tint] = [lum(from), sat(from[0], from[2]), hue(...from)]
  const rest = 0.7 * Math.min(1, Math.max(0.3, lum(skin) / base)) // softer blush on darker skin
  const gleam = 1 - (lum(skin) / 255) ** 2 // pale skin has little room to get lighter
  const out = new ImageData(new Uint8ClampedArray(data), width, height)
  const share = (r, g, b) => {
    if (r < g || r < b || cloth(r, g, b)) return 0
    const s = sat(r, Math.min(g, b))
    return body ? (him ? ramp(0.12, 0.28, s) : ramp(0.035, 0.07, s)) : ramp(own * 0.2, own * 0.45, s) * Math.max(1 - ramp(own + 0.25, own + 0.4, s), ramp(tint - 0.1, tint, hue(r, g, b))) * (s < 0.24 ? 1 : ramp(tint - 0.22, tint - 0.1, hue(r, g, b)))
  }
  let much = new Float32Array(width * height)
  for (let p = 0, i = 0; p < data.length; p += 4, i++) if (data[p + 3]) much[i] = share(data[p], data[p + 1], data[p + 2])
  // The whites of her eyes are painted with grain: evened out, so that no dots stay behind.
  if (!body && !him) much = evened(much, width, height, size < 1 ? 1 : 2)
  for (let p = 0, i = 0; p < data.length; p += 4, i++) {
    const w = much[i]
    if (!w || !data[p + 3]) continue
    const [r, g, b] = [data[p], data[p + 1], data[p + 2]]
    const t = (r * 0.3 + g * 0.59 + b * 0.11) / base
    for (let i = 0; i < 3; i++) {
      const lit = him ? skin[i] * (t <= 1 ? t ** WARM[i] : 1 + (Math.min(t, 1.35) - 1) * gleam) : t <= 1 ? skin[i] * t : skin[i] + (255 - skin[i]) * Math.min(1, (t - 1) * 0.8)
      const v = lit + (data[p + i] - from[i] * t) * rest
      out.data[p + i] = data[p + i] + (v - data[p + i]) * w
    }
  }
  ctx.putImageData(out, 0, 0)
  const made = { ...art, canvas }
  kept.set(key, made)
  if (kept.size > (size < 1 ? 30 : 4)) kept.delete(kept.keys().next().value)
  return made
}

// Painted hair in greys, for dye(). levels: how light its darkest, middle and lightest parts are.
function greyed(data, [lo, mid, hi], skip) {
  const grey = new Uint8ClampedArray(data)
  for (let p = 0; p < data.length; p += 4) {
    if (skip?.(p)) { grey[p + 3] = 0; continue }
    const v = data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11
    grey[p] = v < mid ? 45 + ((v - lo) / Math.max(1, mid - lo)) * 145 : 190 + ((v - mid) / Math.max(1, hi - mid)) * 62
  }
  return grey
}

// A man's head in another skin or hair color, put together from his face and
// his hair and beard.
function remade(face, hair, color) {
  const [x, y] = [Math.min(face.x, hair.x), Math.min(face.y, hair.y)]
  const [w, h] = [Math.max(face.x + face.w, hair.x + hair.w) - x, Math.max(face.y + face.h, hair.y + hair.h) - y]
  let own = hair.canvas
  if (color) {
    const { width, height, data } = hair.data
    const lums = []
    for (let p = 0; p < data.length; p += 4) if (data[p + 3] > 200) lums.push(data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11)
    lums.sort((a, b) => a - b)
    // Theirs is painted nearly black, so its few dark shades are spread out evenly.
    const [lo, hi] = [lums[(lums.length * 0.03) | 0], lums[(lums.length * 0.98) | 0]]
    const grey = new Uint8ClampedArray(data)
    for (let p = 0; p < data.length; p += 4) grey[p] = 105 + 135 * Math.min(1, Math.max(0, (data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11 - lo) / Math.max(1, hi - lo))) ** 0.55
    own = dye(grey, width, height, color)
  }
  const c = makeCanvas(w, h)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(face.canvas, face.x - x, face.y - y, face.w, face.h)
  ctx.drawImage(own, hair.x - x, hair.y - y, hair.w, hair.h)
  return { x, y, w, h, canvas: c }
}

// Her own hair in another color: everything in the picture that is not face.
function redyed(head, face, color) {
  const { width, height, data } = head.data
  const cover = makeCanvas(width, height)
  const cctx = cover.getContext('2d', { willReadFrequently: true })
  cctx.drawImage(face.canvas, face.x - head.x, face.y - head.y)
  const skin = cctx.getImageData(0, 0, width, height).data
  const lum = (d, p) => d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11
  const isFace = (p) => skin[p + 3] > 128 && Math.abs(data[p] - skin[p]) + Math.abs(data[p + 1] - skin[p + 1]) + Math.abs(data[p + 2] - skin[p + 2]) < 60
  const counts = new Uint32Array(256)
  let n = 0
  for (let p = 0; p < data.length; p += 4) if (data[p + 3] > 200 && !isFace(p)) { counts[lum(data, p) | 0]++; n++ }
  const level = (share) => { let t = 0; for (let v = 0; v < 256; v++) if ((t += counts[v]) >= n * share) return v; return 255 }
  const grey = greyed(data, [level(0.03), level(0.5), level(0.98)], isFace)
  const c = makeCanvas(width, height)
  const ctx = c.getContext('2d')
  ctx.drawImage(head.canvas, 0, 0)
  ctx.drawImage(dye(grey, width, height, color), 0, 0)
  return { ...head, canvas: c }
}

// Her head as painted, in another skin color: only what is face changes, not her hair.
function reskinned(head, face, c, skin, key) {
  if (!face) return head
  const { width, height, data } = head.data
  const other = toned({ ...head, canvas: head.canvas }, c.skin, skin, `own|${key}`, 'face', 1)
  const cover = makeCanvas(width, height)
  const t = cover.getContext('2d', { willReadFrequently: true })
  t.drawImage(face.canvas, face.x - head.x, face.y - head.y)
  const bare = t.getImageData(0, 0, width, height)
  // A little beyond the face too, for what shines through at the hairline.
  const near = makeCanvas(width, height).getContext('2d', { willReadFrequently: true })
  for (let a = 0; a < 12; a++) near.drawImage(face.canvas, face.x - head.x + 8 * Math.cos((a * Math.PI) / 6), face.y - head.y + 8 * Math.sin((a * Math.PI) / 6))
  const around = near.getImageData(0, 0, width, height).data
  const mask = new Float32Array(width * height)
  const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)))
  const red = c.id === 'copper' // her hair is close to skin in color
  for (let p = 0, i = 0; p < data.length; p += 4, i++) {
    const [r, g, b] = [data[p], data[p + 1], data[p + 2]]
    const [light, sat, hue] = [r * 0.3 + g * 0.59 + b * 0.11, (r - b) / Math.max(1, r), (r - g) / Math.max(1, r - b)]
    // Black and white hair and a white scarf have no color that could be taken for skin.
    if (c.scarf) mask[i] = ramp(0.2, 0.32, sat) * ramp(0.3, 0.45, hue)
    else if (around[p + 3] > 60) {
      const off = Math.abs(r - bare.data[p]) + Math.abs(g - bare.data[p + 1]) + Math.abs(b - bare.data[p + 2])
      mask[i] = Math.max(bare.data[p + 3] > 60 ? ramp(130, 80, off) : 0, red ? ramp(75, 110, light) * ramp(0.6, 0.5, sat) : ramp(60, 90, light) * ramp(45, 75, r - b))
    }
  }
  evened(mask, width, height, 1).forEach((v, i) => { bare.data[i * 4 + 3] = 255 * v })
  t.putImageData(bare, 0, 0)
  t.globalCompositeOperation = 'source-in'
  t.drawImage(other.canvas, 0, 0)
  const canvas = makeCanvas(width, height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(head.canvas, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.drawImage(cover, 0, 0)
  return { ...head, canvas }
}

// The hair in the shadow behind her neck, in another color.
function shadowed(back, color) {
  const { width, height, data } = back.data
  const grey = new Uint8ClampedArray(data)
  const lum = (p) => data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11
  let [sum, n] = [0, 0]
  for (let p = 0; p < data.length; p += 4) if (data[p + 3] > 200) { sum += lum(p); n++ }
  for (let p = 0; p < data.length; p += 4) grey.fill(66 + lum(p) - sum / n, p, p + 3)
  return { ...back, canvas: dye(grey, width, height, color) }
}

// The pictures of a person's body, face and hair, by their place in DRAW_ORDER.
// person: { who, hair, dye, skin }, where hair is an id from HAIR, dye from
// HAIR_COLORS and skin from SKINS, or null for her own color.
// small: a quarter of the size, for thumbnails. Few full-size ones are kept,
// because phones have little memory for pictures.
const heads = { full: new Map(), small: new Map() }
function parts({ who, hair = 'scarf', dye: tone = null, skin = null, shape }, small = false, figure = 'body') {
  const build = small || !isHim(who) ? null : bodyOf({ who, shape })
  const kept = heads[small ? 'small' : 'full']
  const key = `${who}|${hair}|${tone}|${skin}|${figure}|${build}`
  const hit = kept.get(key) ?? makeParts(who, hair, tone, skin, small ? 0.25 : 1, figure, build).then((made) => {
    if (Object.values(made).includes(null)) kept.delete(key) // a file is missing: try again
    return made
  })
  // The least recently used one goes first.
  kept.delete(key)
  kept.set(key, hit)
  if (kept.size > (small ? 24 : 3)) kept.delete(kept.keys().next().value)
  return hit
}
async function makeParts(who, hair, tone, skinId, size, figure, build) {
  const [made, lids] = await Promise.all([dressedHead(who, hair, tone, skinId, size, figure, build), size === 1 ? closedEyes(who, hair, skinId) : undefined])
  if (lids) made['avatar/lids'] = { ...lids, ...lashes(lids, await drawing(`avatar/${who}/face`)) }
  if (size === 1 && character(who).him) made['avatar/face'] = await drawing(`avatar/${who}/face`)
  return made
}
// The eyelids for a blink, in the person's skin color. Undefined if there are none.
async function closedEyes(who, hair, skinId) {
  const { scarf } = character(who)
  const lids = await drawing(`avatar/${who}/${scarf && hair === 'scarf' ? 'lids-scarf' : 'lids'}`)
  const flesh = SKINS.find((s) => s.id === skinId)?.rgb
  if (!lids || !flesh) return lids ?? undefined
  // Toned together with the face, so that both get the same color.
  const face = await drawing(`avatar/${who}/face`)
  if (!face) return undefined
  const { width, height } = face.data
  const shut = makeCanvas(width, height)
  const ctx = shut.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(face.canvas, 0, 0)
  ctx.drawImage(lids.canvas, lids.x - face.x, lids.y - face.y)
  const all = toned({ ...face, canvas: shut, data: ctx.getImageData(0, 0, width, height) }, character(who).skin, flesh, `${who}|lids|${skinId}`, 'face', 1)
  const canvas = makeCanvas(lids.data.width, lids.data.height)
  const c = canvas.getContext('2d')
  c.drawImage(all.canvas, face.x - lids.x, face.y - lids.y)
  c.globalCompositeOperation = 'destination-in'
  c.drawImage(lids.canvas, 0, 0)
  return { ...lids, canvas }
}
// For a blink in motion: each eye's upper lashes by themselves, and for every column
// how far down they are when it is open (from) and closed (to).
function lashes(lids, face) {
  if (!face) return {}
  const { width: w, height: h } = lids.data
  const read = (draw) => {
    const t = makeCanvas(w, h).getContext('2d', { willReadFrequently: true })
    draw(t)
    return t.getImageData(0, 0, w, h)
  }
  const shut = read((t) => t.drawImage(lids.canvas, 0, 0))
  const open = read((t) => t.drawImage(face.canvas, face.x - lids.x, face.y - lids.y))
  const drawn = lids.data.data
  const at = (d, p) => d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11
  const middle = (d) => {
    const all = []
    for (let p = 0; p < d.length; p += 16) if (drawn[p + 3] > 200) all.push(at(d, p))
    return all.sort((a, b) => a - b)[all.length >> 1]
  }
  const [skin, plain] = [middle(shut.data), middle(drawn)]
  // The columns of each eye.
  const eyes = []
  for (let x = 0; x < w; x++) {
    let [top, end] = [-1, -1]
    for (let y = 0; y < h; y++) if (drawn[(y * w + x) * 4 + 3] > 128) { if (top < 0) top = y; end = y }
    if (end - top < 6) continue
    if (!eyes.length || x - eyes.at(-1).at(-1).x > 6) eyes.push([])
    let [to, least, from] = [-1, plain * 0.86, -1]
    for (let y = top + 3; y <= end; y++) if (at(drawn, (y * w + x) * 4) < least) { least = at(drawn, (y * w + x) * 4); to = y }
    for (let y = top + 2; y < to && from < 0; y++) if (at(open.data, (y * w + x) * 4) < plain * 0.5) from = y
    eyes.at(-1).push({ x, top, end, to, from: from < 0 ? to : from })
  }
  const lines = eyes.filter((e) => e.length > 20).map((eye) => {
    // Beyond the lashes the line goes on level; everywhere it is made smooth.
    const known = eye.filter((c) => c.to >= 0)
    if (known.length < 8) return []
    const near = (c) => (c.to >= 0 ? c : known.reduce((a, b) => (Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a)))
    const full = eye.map((c) => ({ ...c, to: near(c).to, from: near(c).from }))
    const mid = (i, key, r) => full.slice(Math.max(0, i - r), i + r + 1).map((c) => c[key]).sort((a, b) => a - b)
    const calm = full.map((c, i) => ({ ...c, ...Object.fromEntries(['to', 'from'].map((k) => { const v = mid(i, k, 6); return [k, v[v.length >> 1]] })) }))
    return calm.map((c, i) => {
      const about = calm.slice(Math.max(0, i - 4), i + 5)
      const mean = (k) => about.reduce((t, a) => t + a[k], 0) / about.length
      return { ...c, to: mean('to'), from: Math.min(mean('to'), mean('from')) }
    })
  }).flat()
  // The lashes, without the skin between them.
  const low = new Map(lines.map((c) => [c.x, c.to]))
  for (let p = 0; p < shut.data.length; p += 4) {
    const [x, y] = [(p / 4) % w, Math.floor(p / 4 / w)]
    const dark = low.has(x) && y > low.get(x) - 9 ? Math.min(1, Math.max(0, (skin * 0.8 - at(shut.data, p)) / (skin * 0.4))) : 0
    shut.data[p + 3] *= dark
  }
  const lash = makeCanvas(w, h)
  lash.getContext('2d').putImageData(shut, 0, 0)
  return { lash, lines }
}
// His body: the painted figure of his shape (him-<shape>.png) in his own skin color, on
// his own neck, hands and outline. Kept for the latest two.
const builds = new Map()
async function built(own, build, figure, key) {
  const paint = own && (await drawing(`avatar/him-${build}`))
  if (!paint) return own
  if (builds.has(key)) return builds.get(key)
  const canvas = makeCanvas(CANVAS.w, CANVAS.h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  put(ctx, own.canvas, own)
  // The color of his legs is the color of the rest.
  const { data } = ctx.getImageData(330, 1300, 120, 600)
  const found = [[], [], []]
  for (let p = 0; p < data.length; p += 4 * 41) if (data[p + 3] > 200) for (let i = 0; i < 3; i++) found[i].push(data[p + i])
  const skin = found.map((list) => list.sort((a, b) => a - b)[list.length >> 1])
  const c = makeCanvas(CANVAS.w, CANVAS.h)
  const t = c.getContext('2d')
  const colored = toned(paint, null, skin, `him-${build}|${skin}`, 'body', 1)
  put(t, colored.canvas, paint)
  if (figure === 'bare') t.clearRect(400, 0, 203, 596) // his open collar
  ctx.globalCompositeOperation = 'source-atop'
  ctx.drawImage(c, 0, 0)
  const made = { ...own, x: 0, y: 0, w: CANVAS.w, h: CANVAS.h, canvas }
  builds.set(key, made)
  if (builds.size > 2) builds.delete(builds.keys().next().value)
  return made
}
async function dressedHead(who, hair, tone, skinId, size, figure, build) {
  const c = character(who)
  const color = HAIR_COLORS.find((h) => h.id === tone)?.rgb
  const of = (f) => drawing(`avatar/${who}/${f}`)
  const flesh = SKINS.find((s) => s.id === skinId)?.rgb
  const inSkin = (art, name) => toned(art, c.skin, flesh, `${who}|${name}|${skinId}`, name, size)
  const own = inSkin(await of(figure), figure)
  const body = build ? await built(own, build, figure, `${who}|${skinId}|${figure}|${build}`) : own
  if (c.him && (flesh || color)) {
    const [face, hairs] = await Promise.all([of('face'), of('hair')])
    return { 'avatar/body': body, 'avatar/head': face && hairs && remade(inSkin(face, 'face'), hairs, color) }
  }
  if (hair === 'scarf' || hair === 'own') {
    let [head, back] = await Promise.all([of(hair === 'own' && c.scarf ? 'loose' : 'head'), c.hairBack ? of('hair-back') : undefined])
    if (color && head && hair === 'own') {
      const face = await of('face')
      if (face) head = redyed(head, face, color)
    }
    if (flesh && head) head = reskinned(head, await of('face'), c, flesh, `${who}|${hair}|${skinId}`)
    if (color && back && hair === 'own') back = shadowed(back, color)
    return { 'avatar/body': body, 'avatar/head': head, ...(back !== undefined && { 'avatar/hair-back': back }) }
  }
  const style = HAIR.find((h) => h.id === hair)
  const file = `hair/${hair}`
  const [face, front, back, skin] = await Promise.all([of('face'), drawing(file), drawing(`${file}.back`), style.skin ? drawing(`${file}.skin`) : undefined])
  const fit = style.sheet ? c.fit : c.hair
  const wear = (art, tint = color ?? c.color) => art && fitted(art, dye(art.data.data, art.data.width, art.data.height, tint), fit, size, style.sheet && c.turned)
  return { 'avatar/body': body, 'avatar/head': inSkin(face, 'face'), 'avatar/hair': wear(front), 'avatar/hair-back': wear(back), 'avatar/parting': wear(skin, flesh ?? c.skin) }
}

/** The part of the 1000 x 2240 canvas an item covers on this character. */
export async function itemBox(item, who) {
  const art = await itemArt(item, false, isHim(who))
  if (!art) return null
  const worn = item.slot === 'earrings' && who && onEars({ main: art.main.canvas, art }, item, who, null)
  const { x, y, w, h } = (worn || { art }).art.main
  const fit = headFit(who, item)
  if (!fit) return { x, y, w, h }
  const at = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => fit.transformPoint({ x: a, y: b }))
  const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)]
  const [left, top] = [Math.min(...xs), Math.min(...ys)]
  return { x: left, y: top, w: Math.max(...xs) - left, h: Math.max(...ys) - top }
}

// Under some clothes she shows no straps, and under short tops no suit at the waist.
const figureFor = (worn) => { const has = (flag) => Object.values(worn).some((id) => ITEMS.get(id)[flag]); return has('midriff') ? 'midriff' : has('bare') ? 'bare' : 'body' }

// Everything the figure needs, ready to paint in one go.
async function figure(person, worn, lookOf) {
  const layers = { who: person.who, skin: person.skin, shape: bodyOf(person) }
  await Promise.all([
    ...Object.entries(worn).map(async ([slot, id]) => {
      layers[slot] = await dressed(ITEMS.get(id), lookOf(id), false, isHim(person.who))
    }),
    parts(person, false, figureFor(worn)).then((made) => Object.assign(layers, made)),
    drawing(isHim(person.who) ? 'avatar/him-tuck-mask' : 'avatar/tuck-mask').then((m) => { layers['avatar/tuck-mask'] = m }),
  ])
  if (layers.earrings) layers.earrings = onEars(layers.earrings, ITEMS.get(worn.earrings), person.who, person.hair)
  return layers
}

// The soft shadow a piece throws on whatever is already painted under it. It does
// not change with the color, so it is kept, at a quarter of the size.
const shadows = new WeakMap()
function castShadow(ctx, key, canvas, a, [blur, down, dark]) {
  const k = 1 / STEP
  let made = shadows.get(key)
  if (!made) {
    const edge = blur * 2
    const [w, h] = [Math.ceil((a.w + edge * 2) * k), Math.ceil((a.h + edge * 2) * k)]
    made = { canvas: makeCanvas(w, h), x: a.x - edge + down * 0.6, y: a.y - edge + down, w: w / k, h: h / k }
    const c = made.canvas.getContext('2d')
    // The piece itself is drawn out of sight, so that only its shadow lands.
    c.shadowColor = `rgb(38 18 30 / ${dark})`
    c.shadowBlur = blur * k
    c.shadowOffsetX = w * 2
    c.drawImage(canvas, edge * k - w * 2, edge * k, a.w * k, a.h * k)
    shadows.set(key, made)
  }
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  put(ctx, made.canvas, made)
  ctx.restore()
}
// How far each kind of piece stands off: [blur, distance, darkness].
const SHADOWS = { outer: [26, 15, 0.42], bag: [20, 12, 0.36], bottom: [14, 9, 0.34], dress: [14, 9, 0.34], top: [14, 9, 0.34], vest: [14, 9, 0.34], scarf: [14, 9, 0.36], belt: [9, 6, 0.36], necklace: [6, 5, 0.34], bracelet: [6, 5, 0.34], shoes: [7, 4, 0.34], gloves: [6, 3, 0.26] }

// Whether an outfit is from the men's side.
const forHim = (worn) => Object.values(worn).some((id) => ITEMS.get(id).for === 'him')
// What a jacket leaves in view of the top under it on a man: no sleeves beside its sleeves.
const UNDER = new Path2D('M420 250H580L610 438L678 477L694 1247H316L324 480L390 442Z')

// Beside and under a vest: the body of a tucked shirt, without its sleeves.
const WAIST = new Path2D('M392 600H608L640 830H378Z')
// Her body without her arms. Under a coat with sleeves, only this much of a top or
// a dress can show beside the coat.
const TORSO = new Path2D('M455 380H530L545 492L580 500L596 595L578 700L592 775L610 815L668 900L690 980H1000V2240H0V980H370L384 900L408 830L416 775L410 690L390 595L398 495L440 488Z')
// Her arms down to the wrists, which nothing should show of beside an open coat's sleeves.
const ARMS = new Path2D('M398 495L240 760L262 860L385 925L425 880L438 775L414 690L390 595ZM582 490H640L730 960L650 975L592 830L568 770L574 700L596 595Z')
function underCoat(layer, coat) {
  const c = makeCanvas(CANVAS.w, CANVAS.h)
  const t = c.getContext('2d')
  t.fill(TORSO)
  put(t, coat.main, coat.art.main)
  t.globalCompositeOperation = 'source-in'
  const top = makeCanvas(CANVAS.w, CANVAS.h)
  const u = top.getContext('2d')
  put(u, layer.main, layer.art.main)
  if (layer.art.detail) put(u, layer.art.detail.canvas, layer.art.detail)
  t.drawImage(top, 0, 0)
  return { ...layer, main: c, art: { ...layer.art, main: { x: 0, y: 0, w: CANVAS.w, h: CANVAS.h, canvas: c }, detail: null } }
}
// The hand that carries a bag.
const HAND = new Path2D('M688 1139H812V1296H688Z')
// How far a watch moves down so that most of it shows below these sleeves.
function peek(art, over) {
  const x = art.x + art.w / 2
  let cuff = 0
  for (const layer of over) {
    const m = layer?.art.main
    if (!m) continue
    const [sx, sy] = [m.data.width / m.w, m.data.height / m.h]
    const col = Math.round((x - m.x) * sx)
    if (col < 0 || col >= m.data.width) continue
    for (let row = Math.min(m.data.height - 1, Math.round((1160 - m.y) * sy)); row > (art.y - m.y) * sy; row--) if (m.data.data[(row * m.data.width + col) * 4 + 3] > 128) { cuff = Math.max(cuff, m.y + row / sy); break }
  }
  return cuff ? Math.max(0, cuff - art.y - art.h * 0.3) : 0
}

// How far a bracelet moves down her arm to show below a long sleeve, or null if
// no sleeve covers her wrist.
const WRIST = [0.158, 531] // the middle of the arm: x = y * a + b
function pushed(art, over) {
  const solid = (y) => over.some((layer) => {
    const m = layer?.art.main
    if (!m) return false
    const [col, row] = [Math.round(((y * WRIST[0] + WRIST[1] - m.x) * m.data.width) / m.w), Math.round(((y - m.y) * m.data.height) / m.h)]
    return col >= 0 && row >= 0 && col < m.data.width && row < m.data.height && m.data.data[(row * m.data.width + col) * 4 + 3] > 128
  })
  const end = art.y + art.h
  if (!solid(end - 6)) return null
  let y = end
  while (y < 1040 && solid(y)) y += 2
  return y < 1040 ? Math.min(44, y - end + art.h * 0.5) : 0
}

// Tall boots and trousers. Boots wide enough at the top go around the trousers,
// which end inside them; any others stay under, and show from the hem down.
const KNEE = 1350
const TALL = 1750 // boots that reach above this are tall, trousers that reach below it are long
const bootFits = new WeakMap() // what was worked out for a boot, by trousers
function bootFit(boot, legs) {
  if (!bootFits.has(boot)) bootFits.set(boot, new WeakMap())
  const known = bootFits.get(boot)
  if (!known.has(legs)) known.set(legs, workOut(boot, legs))
  return known.get(legs)
}
function workOut(boot, legs) {
  if (boot.y > TALL || legs.y + legs.h < TALL) return null
  const solid = (a, x, y) => {
    const [col, row] = [Math.round(((x - a.x) * a.data.width) / a.w), Math.round(((y - a.y) * a.data.height) / a.h)]
    return col >= 0 && row >= 0 && col < a.data.width && row < a.data.height && a.data.data[(row * a.data.width + col) * 4 + 3] > 128
  }
  const ends = (a, y) => { const on = []; for (let x = 0; x < CANVAS.w; x += 2) if (solid(a, x, y)) on.push(x); return [on[0], on.at(-1)] }
  const [[a, b], [c, d]] = [ends(boot, boot.y + 50), ends(legs, boot.y + 50)]
  // Over the knee they would turn trousers into shorts.
  const around = boot.y > KNEE && a <= c + 8 && b >= d - 8
  // The edge to cut along: the top of the boots, or the hem of the trousers.
  const edge = []
  for (let x = 0; x < CANVAS.w; x += 4) {
    let y = null
    if (around) { for (let t = boot.y; t < boot.y + 120 && y === null; t += 2) if (solid(boot, x, t)) y = t + 8 }
    else for (let t = legs.y + legs.h; t > TALL && y === null; t -= 2) if (solid(legs, x, t)) y = t - 8
    if (y !== null) edge.push([x, y])
  }
  if (!edge.length) return null
  // Trousers a little wider than the boots end at the boots' highest point on that side.
  if (around) for (const at of [edge.slice(0, 6), edge.slice(-6)]) {
    const top = Math.min(...at.map(([, y]) => y))
    for (const e of at) e[1] = top
  }
  const cut = new Path2D()
  const far = around ? CANVAS.h : 0
  cut.moveTo(0, far)
  cut.lineTo(0, edge[0][1])
  for (const [x, y] of edge) cut.lineTo(x, y)
  cut.lineTo(CANVAS.w, edge.at(-1)[1])
  cut.lineTo(CANVAS.w, far)
  return { around, cut }
}

// Her feet point straight down. In shoes that are turned out they turn with them,
// from the ankle on: [how far, how much longer]. The one behind goes first.
const FEET = [{ x: 420, y: 1955, w: 53, h: 150, side: -1 }, { x: 473, y: 2005, w: 57, h: 145, side: 1 }]
function turnFeet(ctx, canvas, a, [far, longer]) {
  const from = makeCanvas(CANVAS.w, CANVAS.h)
  put(from.getContext('2d'), canvas, a)
  for (const { x, y, w, h } of FEET) ctx.clearRect(x, y, w, h)
  for (const { x, y, w, h, side } of FEET) for (let d = 0; d < h * longer; d++) ctx.drawImage(from, x, y + Math.min(d / longer, h - 1), w, 1, x + (side * far * d * d) / (d + 30), y + d, w, 1)
}

// His neck is painted only up to the jaw. For a head that moves, the edge of the
// jaw goes along with the head, and the neck runs on behind it.
const necks = new WeakMap()
// face: his head without hair, which shows where the jaw is.
function loosen(body, head, face) {
  if (necks.get(head)?.body === body) return necks.get(head)
  const [x, y, w, h] = [360, 230, 290, 170]
  const read = (a) => {
    const c = makeCanvas(w, h)
    const t = c.getContext('2d', { willReadFrequently: true })
    t.drawImage(a.canvas, a.x - x, a.y - y, a.w, a.h)
    return t.getImageData(0, 0, w, h)
  }
  const [skin, bare, hair] = [read(body), read(face), read(head)]
  const solid = (img, px, py) => img.data[(py * w + px) * 4 + 3] > 128
  const jaw = Array.from({ length: w }, (_, px) => { for (let py = h - 1; py >= 0; py--) if (solid(bare, px, py) && solid(bare, px, Math.max(0, py - 6))) return py; return -1 })
  const chin = Math.max(...jaw) + 6
  let [left, right] = [0, w - 1]
  while (left < w && !solid(skin, left, chin)) left++
  while (right > 0 && !solid(skin, right, chin)) right--
  const [neck, edge] = [new ImageData(w, h), new ImageData(w, h)]
  neck.data.set(skin.data)
  const move = (px, py) => { const p = (py * w + px) * 4; edge.data.set(skin.data.subarray(p, p + 4), p); neck.data.fill(0, p, p + 4) }
  const EDGE = 16
  for (let px = 0; px < w; px++) {
    if (jaw[px] < 0) continue
    const from = Math.min(h - 1, jaw[px] + Math.round(EDGE * Math.max(0, Math.min(1, (px - left) / 24, (right - px) / 24))) + 1)
    for (let py = 0; py < from; py++) move(px, py)
    const p = (from * w + px) * 4
    for (let py = Math.max(0, jaw[px] - 46); py < from; py++) neck.data.set(skin.data.subarray(p, p + 4), (py * w + px) * 4)
  }
  // Hair beside the neck stays there too, so that no gap opens between them.
  const NEAR = 9
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    if (jaw[px] >= py || !(solid(neck, Math.min(w - 1, px + NEAR), py) || solid(neck, Math.max(0, px - NEAR), py))) hair.data[(py * w + px) * 4 + 3] = 0
  }
  const made = { body, x, y, w, h, neck: makeCanvas(w, h), chin: makeCanvas(w, h) }
  const nape = makeCanvas(w, h)
  nape.getContext('2d').putImageData(hair, 0, 0)
  const under = made.neck.getContext('2d')
  under.putImageData(neck, 0, 0)
  under.globalCompositeOperation = 'destination-over'
  under.drawImage(nape, 0, 0)
  made.chin.getContext('2d').putImageData(edge, 0, 0)
  necks.set(head, made)
  return made
}

// What moves with the head.
const HEADWEAR = new Set(['avatar/parting', 'avatar/head', 'earrings', 'avatar/hair', 'glasses', 'hat'])

const longLegs = (worn) => !!worn.bottom && !['Skirts', 'Shorts'].includes(ITEMS.get(worn.bottom).group)

// A long skirt hides her knees and calves as trousers do.
const hidesLegs = (worn, layers) => (longLegs(worn) ? 'trousers' : !isHim(layers.who) && ['bottom', 'dress'].some((k) => { const m = worn[k] && layers[k]?.art.main; return m && m.y + m.h > 1500 }) ? 'skirt' : '')
const looksLeft = (who) => { const { head } = character(who) ?? {}; return !!head && head[0] < head[1] }
const overOf = (worn) => worn.outer && (['Blazers', 'Suit jackets', 'Overshirts'].includes(ITEMS.get(worn.outer).group) ? 'jacket' : 'coat')

// Paints the figure and lists its clothes front to back.
// split: contexts for the hair behind her, the body, the head and the bag, to paint
// each on its own, so that they can move.
function paintFigure(main, layers, worn, lookOf, split = null) {
  for (const c of [main, ...Object.values(split ?? {})]) c.clearRect(0, 0, CANVAS.w, CANVAS.h)
  const onto = (slot) => (!split ? main : slot === 'avatar/hair-back' ? split.hair : slot === 'bag' ? split.bag : HEADWEAR.has(slot) ? split.head : split.body)
  const hits = []
  const tuck = worn.top && worn.bottom && !lookOf(worn.top).over
  const him = layers.who ? isHim(layers.who) : forHim(worn)
  // The body, without what would show beside these clothes.
  const cuts = Object.entries(layers).map(([, l]) => l?.art?.cut).filter(Boolean)
  const body = layers['avatar/body']
  const turn = worn.shoes && ITEMS.get(worn.shoes).turn
  const outer = !him && layers.outer && ITEMS.get(worn.outer)
  const sleeved = outer && wornOpen(outer, lookOf(worn.outer))
  let trimmed = null
  if ((cuts.length || sleeved) && body) {
    trimmed = makeCanvas(CANVAS.w, CANVAS.h)
    const t = trimmed.getContext('2d')
    put(t, body.canvas, body)
    if (turn) turnFeet(t, body.canvas, body, turn)
    t.globalCompositeOperation = 'destination-out'
    for (const cut of cuts) put(t, cut.canvas, cut)
    if (sleeved) t.fill(ARMS)
  }
  // His hair, pressed down under a hat.
  let pressed = null
  const cap = him && layers.hat && HIS_HATS[worn.hat]
  if (cap && layers['avatar/head']) {
    pressed = makeCanvas(CANVAS.w, CANVAS.h)
    const t = pressed.getContext('2d')
    put(t, layers['avatar/head'].canvas, layers['avatar/head'])
    t.globalCompositeOperation = 'destination-out'
    const f = headFit(layers.who, ITEMS.get(worn.hat))
    if (f) t.setTransform(f)
    t.fill(aboveHat(cap))
    // And the soft shade of the hat on what is left of it.
    t.globalCompositeOperation = 'source-atop'
    const under = makeCanvas(CANVAS.w, CANVAS.h)
    const u = under.getContext('2d')
    if (f) u.setTransform(f)
    put(u, layers.hat.main, layers.hat.art.main)
    u.setTransform(1, 0, 0, 1, 0, 0)
    u.globalCompositeOperation = 'source-in'
    u.fillStyle = 'rgb(45 18 12)'
    u.fillRect(0, 0, CANVAS.w, CANVAS.h)
    t.setTransform(1, 0, 0, 1, 0, 0)
    for (const [down, alpha] of [[5, 0.16], [10, 0.12], [16, 0.09], [23, 0.06]]) {
      t.globalAlpha = alpha
      t.drawImage(under, 0, down)
    }
  }
  const whole = layers
  if (outer && (!outer.arms || sleeved)) {
    layers = { ...layers }
    for (const slot of ['top', 'dress']) if (layers[slot]) layers[slot] = underCoat(layers[slot], layers.outer)
  }
  const boots = !him && layers.shoes && layers.bottom && bootFit(layers.shoes.art.main, layers.bottom.art.main)
  const order = boots?.around ? DRAW_ORDER.filter((s) => s !== 'shoes').flatMap((s) => (s === 'bottom' ? [s, 'shoes'] : s)) : DRAW_ORDER
  const low = !him && layers.bracelet ? pushed(layers.bracelet.art.main, [whole.outer, whole.top, whole.dress]) : null
  // The head once more with its eyes closed: hair, glasses and hat stay in front of them.
  if (split?.shut && layers['avatar/lids']) {
    const top = Object.fromEntries(Object.entries(layers).filter(([slot]) => HEADWEAR.has(slot) || slot === 'who' || slot === 'skin' || slot === 'shape'))
    paintFigure(split.shut, { ...top, 'avatar/shut': layers['avatar/lids'] }, worn, lookOf)
  }
  const neck = split && him && body && layers['avatar/face'] && layers['avatar/head'] && loosen(body, layers['avatar/head'], layers['avatar/face'])
  if (neck) put(split.head, neck.chin, neck)
  // A shadow falls on the body, and on the hair behind it.
  const shade = (...of) => { for (const c of split ? [split.hair, split.body] : [main]) castShadow(c, ...of) }
  for (const step of order) {
    const ctx = split?.behind && step.endsWith('.back') ? split.behind : onto(step.startsWith('avatar/') ? step : step.split('.')[0])
    if (step.startsWith('avatar/')) {
      if (step === 'avatar/head' && pressed) ctx.drawImage(pressed, 0, 0)
      else if (step === 'avatar/body' && trimmed) ctx.drawImage(trimmed, 0, 0)
      else if (layers[step]) put(ctx, layers[step].canvas, layers[step])
      if (step === 'avatar/head' && layers['avatar/shut']) put(ctx, layers['avatar/shut'].canvas, layers['avatar/shut'])
      if (step === 'avatar/body' && neck) {
        ctx.clearRect(neck.x, neck.y, neck.w, neck.h)
        put(ctx, neck.neck, neck)
      }
      continue
    }
    const [slot, part] = step.split('.')
    const layer = layers[slot]
    if (!layer) continue
    if (part === 'back') {
      if (layer.back) put(ctx, layer.back, layer.art.back)
      continue
    }
    if ((part === 'tucked' && !tuck) || (part === 'over' && tuck)) continue
    // On a man a watch goes under the sleeve, and slides down until it shows.
    // On a woman it does so only when a sleeve reaches her wrist.
    if (slot === 'bracelet' && (him || low !== null) !== (part === 'under')) continue
    // His belt sits on the trousers, so a top that hangs over them hides it.
    if (him && slot === 'belt' && worn.top && !tuck) continue
    const slide = part !== 'under' ? 0 : him ? peek(layer.art.main, [layers.outer, layers.top]) : low
    const aslant = him ? 0 : slide * WRIST[0]
    const inside = him && (slot === 'top' || slot === 'vest') && layers.outer
    ctx.save()
    if (inside) ctx.clip(UNDER)
    if (slide) ctx.translate(aslant, slide)
    if (boots && slot === (boots.around ? 'bottom' : 'shoes')) {
      const c = makeCanvas(CANVAS.w, CANVAS.h)
      const t = c.getContext('2d')
      put(t, layer.main, layer.art.main)
      if (layer.art.detail) put(t, layer.art.detail.canvas, layer.art.detail)
      t.globalCompositeOperation = 'destination-out'
      t.fill(boots.cut)
      shade(boots, c, { x: 0, y: 0, w: CANVAS.w, h: CANVAS.h }, SHADOWS[slot])
      ctx.drawImage(c, 0, 0)
    } else if (slot === 'legwear' && layers.shoes?.art.cut) {
      // Tights go where the feet go.
      const c = makeCanvas(CANVAS.w, CANVAS.h)
      const t = c.getContext('2d')
      put(t, layer.main, layer.art.main)
      if (turn) turnFeet(t, layer.main, layer.art.main, turn)
      t.globalCompositeOperation = 'destination-out'
      put(t, layers.shoes.art.cut.canvas, layers.shoes.art.cut)
      ctx.drawImage(c, 0, 0)
    } else if (part === 'tucked') {
      const c = makeCanvas(CANVAS.w, CANVAS.h)
      const t = c.getContext('2d')
      put(t, layer.main, layer.art.main)
      if (layer.art.detail) put(t, layer.art.detail.canvas, layer.art.detail)
      const mask = layers['avatar/tuck-mask']
      if (mask) {
        // Shadow the cloth just inside the cut, then cut.
        t.globalCompositeOperation = 'source-atop'
        t.globalAlpha = 0.3
        for (const dx of [-3, 3]) t.drawImage(mask.canvas, mask.x + dx, mask.y - 3, mask.w, mask.h)
        t.globalAlpha = 1
        t.globalCompositeOperation = 'destination-out'
        put(t, mask.canvas, mask)
      }
      const aside = inside && layers.outer.art.cut
      if (aside) {
        t.globalCompositeOperation = 'destination-out'
        put(t, aside.canvas, aside)
      }
      if (slot === 'top' && !him && layers.vest && !wornOpen(ITEMS.get(worn.vest), lookOf(worn.vest))) {
        // A vest holds the shirt in at the waist.
        t.globalCompositeOperation = 'destination-out'
        t.fill(WAIST)
      }
      shade(layer.art, c, { x: 0, y: 0, w: CANVAS.w, h: CANVAS.h }, SHADOWS.top)
      ctx.drawImage(c, 0, 0)
    } else {
      const fit = headFit(layers.who, ITEMS.get(worn[slot]))
      if (SHADOWS[slot] && !inside) shade(layer.art.main, layer.main, layer.art.main, SHADOWS[slot])
      ctx.save()
      if (fit) ctx.transform(fit.a, fit.b, fit.c, fit.d, fit.e, fit.f)
      const aside = inside && layers.outer.art.cut
      if (aside) {
        // Nor does it show between the jacket and its sleeves.
        const c = makeCanvas(CANVAS.w, CANVAS.h)
        const t = c.getContext('2d')
        put(t, layer.main, layer.art.main)
        t.globalCompositeOperation = 'destination-out'
        put(t, aside.canvas, aside)
        ctx.drawImage(c, 0, 0)
      } else put(ctx, layer.main, layer.art.main)
      const skin = layer.art.skin && (SKINS.find((k) => k.id === layers.skin)?.rgb ?? character(layers.who)?.skin)
      if (skin) put(ctx, flesh(layer.art.skin, skin), layer.art.skin)
      if (layer.art.detail) put(ctx, layer.art.detail.canvas, layer.art.detail)
      ctx.restore()
    }
    if (ITEMS.get(worn[slot]).held && body) {
      // His fingers close over the handles.
      ctx.clip(HAND)
      ctx.drawImage(trimmed ?? body.canvas, ...(trimmed ? [0, 0] : [body.x, body.y, body.w, body.h]))
    }
    ctx.restore()
    hits.unshift({ id: worn[slot], art: slide ? { ...layer.art.main, x: layer.art.main.x + aslant, y: layer.art.main.y + slide } : whole[slot].art.main, fit: headFit(layers.who, ITEMS.get(worn[slot])) })
  }
  // The still picture is the parts on top of each other.
  const shape = (hits.shape = inClothes(layers.shape, hidesLegs(worn, layers), overOf(worn), looksLeft(layers.who)))
  if (!split) reshape(main, shape)
  else for (const [part, c] of Object.entries(split)) if (part !== 'shut' && (part !== 'bag' || worn.bag)) reshape(c, shape, part === 'head' || part === 'hair' ? 760 : undefined)
  if (split) for (const part of ['hair', 'body', 'head', 'bag']) main.drawImage(split[part].canvas, 0, 0)
  return hits
}

/** Draws the whole figure. Stale calls are dropped so the last look wins. */
let ticket = 0
let had = new Set() // what was worn the last time
let shown = [] // front to back, for finding what was tapped
export async function drawAvatar(canvas, person, worn, lookOf, living = null) {
  const mine = ++ticket
  const [now, look] = [{ ...worn }, (id) => lookOf(id)]
  const layers = await figure({ ...person }, now, look)
  if (mine !== ticket) return
  shown = paintFigure(canvas.getContext('2d'), layers, now, look, living?.ctx)
  const lids = layers['avatar/lids']
  living?.show({ eyes: lids ? { ...lids, place: facePlace(shown.shape), behind: !!now.glasses } : null, isHim: isHim(person.who), fresh: Object.values(now).some((id) => !had.has(id)) && had.size > 0 })
  had = new Set(Object.values(now))
}

/** Gets someone ready out of sight, so that they are there at once when asked for. */
export const warm = (person, worn, lookOf) => figure(person, worn, lookOf).catch(() => {})

/** Which worn item is painted at this point of the canvas, if any. */
export function itemAt(x, y) {
  ;[x, y] = offShape(shown.shape, x, y)
  return shown.find(({ art, fit }) => {
    const at = fit ? fit.inverse().transformPoint({ x, y }) : { x, y }
    const px = Math.floor(((at.x - art.x) / art.w) * art.data.width)
    const py = Math.floor(((at.y - art.y) / art.h) * art.data.height)
    return px >= 0 && py >= 0 && px < art.data.width && py < art.data.height && art.data.data[(py * art.data.width + px) * 4 + 3] > 8
  })?.id
}

const thumbs = new Map() // the latest ones, so that going back to a tab is quick
/** Draws one item, centred, into a thumbnail canvas. */
export async function drawThumb(canvas, item, look, him = false) {
  const key = (canvas.dataset.key = `${item.id}|${look.color}|${look.shade}|${look.fabric}|${look.print}|${wornOpen(item, look)}|${him}`)
  const name = `${key}|${canvas.width}`
  const old = thumbs.get(name)
  if (old) {
    canvas.parentElement?.classList.remove('empty')
    const ctx = canvas.getContext('2d')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(old, 0, 0)
    return
  }
  const current = () => canvas.isConnected && canvas.dataset.key === key
  const layer = await inTurn(async () => { await null; return current() ? dressed(item, look, true, him) : null })
  if (!current()) return
  canvas.parentElement?.classList.toggle('empty', !layer)
  if (!layer) return
  const { main, back, detail } = layer.art
  const boxes = [main, back, detail].filter(Boolean)
  const x0 = Math.min(...boxes.map((b) => b.x))
  const y0 = Math.min(...boxes.map((b) => b.y))
  const x1 = Math.max(...boxes.map((b) => b.x + b.w))
  const y1 = Math.max(...boxes.map((b) => b.y + b.h))
  const k = Math.min((canvas.width * 0.84) / (x1 - x0), (canvas.height * 0.86) / (y1 - y0), 1.5)
  const ctx = canvas.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.setTransform(k, 0, 0, k, canvas.width / 2 - (k * (x0 + x1)) / 2, canvas.height / 2 - (k * (y0 + y1)) / 2)
  if (back) put(ctx, layer.back, back)
  put(ctx, layer.main, main)
  if (detail) put(ctx, detail.canvas, detail)
  letGo([item.id])
  const copy = makeCanvas(canvas.width, canvas.height)
  copy.getContext('2d').drawImage(canvas, 0, 0)
  thumbs.set(name, copy)
  if (thumbs.size > 100) thumbs.delete(thumbs.keys().next().value)
}

/** Draws a whole outfit without anyone in it, into a tile. */
export const drawOutfit = (canvas, outfit) => inTurn(() => paintOutfit(canvas, outfit).finally(() => letGo(Object.values(outfit.worn))))
async function paintOutfit(canvas, { worn, looks }) {
  if (!canvas.isConnected) return
  const lookOf = (id) => looks[id]
  const layers = {}
  await Promise.all([
    ...Object.entries(worn).map(async ([slot, id]) => { layers[slot] = await dressed(ITEMS.get(id), looks[id], false, forHim(worn)) }),
    drawing(forHim(worn) ? 'avatar/him-tuck-mask' : 'avatar/tuck-mask').then((m) => { layers['avatar/tuck-mask'] = m }),
  ])
  if (!canvas.isConnected) return
  const whole = makeCanvas(CANVAS.w, CANVAS.h)
  paintFigure(whole.getContext('2d'), layers, worn, lookOf)
  const boxes = Object.values(worn).flatMap((id, i) => { const l = layers[Object.keys(worn)[i]]; return l ? [l.art.main, l.art.back].filter(Boolean) : [] })
  const [x0, y0] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))]
  const [w, h] = [Math.max(...boxes.map((b) => b.x + b.w)) - x0, Math.max(...boxes.map((b) => b.y + b.h)) - y0]
  const k = Math.min((canvas.width * 0.9) / w, (canvas.height * 0.93) / h)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(whole, x0, y0, w, h, (canvas.width - w * k) / 2, (canvas.height - h * k) / 2, w * k, h * k)
}

/** Draws a person's face and hair into a small round button. person.on: { id, look } of the earrings, or null for none. */
export async function drawFace(canvas, person, zoom = 1) {
  const key = (canvas.dataset.key = JSON.stringify(person))
  const { on = ownPair(person.who).earrings && { id: ownPair(person.who).earrings } } = person
  const it = on && ITEMS.get(on.id)
  const [head, pair] = await Promise.all([parts(person, canvas.width < 300), it && dressed(it, on.look ?? { color: it.color, shade: it.shade, fabric: it.fabrics[0], print: 'plain' })])
  const made = { ...head, ...(pair && { earrings: onEars(pair, it, person.who, person.hair) }) }
  if (canvas.dataset.key !== key) return
  const ctx = canvas.getContext('2d')
  const him = isHim(person.who) // his head is higher and smaller
  const k = (canvas.width / (him ? 420 : 500)) * zoom
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(k, 0, 0, k, canvas.width / 2 - 500 * k, canvas.height / 2 - (him ? 206 : 270) * k)
  ctx.imageSmoothingQuality = 'high'
  for (const step of DRAW_ORDER) {
    if (step === 'earrings' && made.earrings) put(ctx, made.earrings.main, made.earrings.art.main)
    else if (step.startsWith('avatar/') && made[step]) put(ctx, made[step].canvas, made[step])
  }
}

/** Draws someone in plain underclothes, him down to the hips and her down to the knees, into a button for their body shape. */
export const drawBody = (canvas, person) => {
  const key = (canvas.dataset.key = JSON.stringify(person))
  return inTurn(async () => {
    if (canvas.dataset.key !== key || canvas.dataset.done === key) return
    const whole = makeCanvas(CANVAS.w, CANVAS.h)
    // Of her only the body, because long hair hides the shape of it.
    const her = !isHim(person.who)
    if (her) {
      const b = (await parts(person))['avatar/body']
      put(whole.getContext('2d'), b.canvas, b)
      reshape(whole.getContext('2d'), inClothes(bodyOf(person)))
    } else await drawActor(whole, person, {}, () => null)
    if (canvas.dataset.key !== key) return
    const ctx = canvas.getContext('2d')
    const [x, y, w] = her ? [45, 325, 930] : [115, 60, 780]
    const h = (canvas.height / canvas.width) * w
    ctx.imageSmoothingQuality = 'high'
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(whole, x, y, w, h, 0, 0, canvas.width, canvas.height)
    canvas.dataset.done = key
  })
}

// Draws an item so that its top centre is at x, y.
function putPiece(ctx, layer, x, y, sx, sy = sx) {
  const { main, back, detail } = layer.art
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  ctx.translate(-main.x - main.w / 2, -main.y)
  if (back) put(ctx, layer.back, back)
  put(ctx, layer.main, main)
  if (detail) put(ctx, detail.canvas, detail)
  ctx.restore()
}

/** A canvas holding one item at a scale, or null. Used in the closet and while dragging. */
export async function pieceCanvas(item, look, sx, sy = sx, onShelf = true, him = false) {
  const layer = await dressed(item, look, onShelf, him)
  if (!layer) return null
  const { main } = layer.art
  const pad = 12 // room for details that stick out
  const c = makeCanvas(main.w * sx + pad * 2, main.h * sy + pad * 2)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  putPiece(ctx, layer, c.width / 2, pad, sx, sy)
  c.pad = pad
  return c
}

const HANGS = new Set(['top', 'vest', 'bottom', 'dress', 'outer', 'legwear'])
/** How big an item is on the closet rail. */
async function railSize(item) {
  const { scale, squash, step, hats } = ROOM.rail
  if (HANGS.has(item.slot)) return [scale * squash, scale]
  const box = item.whole ? (await pairArt(item))?.main : await itemBox(item)
  if (box && item.slot === 'hat') return Array(2).fill(Math.min((hats.step * 0.94) / box.w, 130 / box.h))
  const k = box ? Math.min((step * 1.15) / box.w, 260 / box.h, 1.1) : 1
  return [k, k]
}

// The pieces in the closet, small and ready, because the closet opens after every game.
const pieces = new Map() // the latest ones
/** A piece as it is in the closet: on the rail, or in a box of [x, y, width, height]. Null if it is missing. */
export async function closetPiece(item, look, box, him = false) {
  const key = [item.id, look.color, look.shade, look.fabric, look.print, wornOpen(item, look), him && !!item.his, box?.[2], box?.[3]].join('|')
  let made = pieces.get(key)
  if (!made) {
    if (box) {
      const layer = await dressed(item, look, true)
      const { w, h } = layer?.art.main ?? {}
      made = layer && (await pieceCanvas(item, look, Math.min(box[2] / w, box[3] / h)))
    } else made = await pieceCanvas(item, look, ...(await railSize(item)), true, him)
    if (!made) return null
    letGo([item.id])
  }
  pieces.delete(key)
  pieces.set(key, made)
  if (pieces.size > 90) pieces.delete(pieces.keys().next().value)
  const copy = makeCanvas(made.width, made.height)
  copy.getContext('2d').drawImage(made, 0, 0)
  copy.pad = made.pad
  return copy
}

/* ---------- the room ---------- */

export const plainDecor = (him = false) => ({ ...Object.fromEntries(DECOR.map((d) => [d.id, d.color ?? d.pick]).filter(([, v]) => v)), ...(him && { style: 'loft' }) })

// The room as decorated, in one picture. Kept until something changes.
const decorated = new Map() // the latest two, because she and he have one each
function roomPicture(decor) {
  const key = JSON.stringify(decor)
  const picture = decorated.get(key) ?? paintRoom(decor)
  decorated.delete(key)
  decorated.set(key, picture)
  if (decorated.size > 2) decorated.delete(decorated.keys().next().value)
  return picture
}
// A picture in full color, ready for another one: its middle grey becomes the paint.
function inGreys(art) {
  const { width, height, data } = art.data
  const out = new ImageData(new Uint8ClampedArray(data), width, height)
  const counts = new Uint32Array(256)
  let n = 0
  for (let p = 0; p < data.length; p += 4) if (data[p + 3]) { counts[(out.data[p] = data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11)]++; n++ }
  let middle = 0
  for (let t = 0; t < n / 2; middle++) t += counts[middle]
  for (let p = 0; p < data.length; p += 4) out.data[p] *= NEUTRAL / middle
  return { ...art, data: out }
}
const coats = new Map() // the latest paint on each part
async function paintRoom(decor) {
  const layers = await Promise.all(decorParts(decor).slice(1).map(async ({ id, file = id, color, pick, options, own }) => {
    const choice = decor[id] ?? color ?? pick
    if (choice === 'none' || choice === 'plain' || choice === 'off') return null
    const art = await drawing(`rooms/${options ? `${file}-${choice}` : file}`)
    if (!art || !color || choice === 'painted') return art
    if (coats.get(id)?.choice !== choice) {
      const [name, shade] = choice.split(' ')
      coats.set(id, { choice, canvas: tint(own ? inGreys(art) : art, { color: name, shade: +shade, fabric: 'cotton', print: 'plain' }, null) })
    }
    return { ...art, canvas: coats.get(id).canvas }
  }))
  const c = makeCanvas(ROOM.w, ROOM.h)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.scale(ROOM.w / CANVAS.w, ROOM.w / CANVAS.w)
  for (const art of layers) if (art) put(ctx, art.canvas, art)
  return c
}

/** Paints the empty room, with bare hangers at these places and the shadow of who stands there. */
export async function drawRoom(ctx, decor, hangers, him) {
  const picture = await roomPicture({ ...decor })
  ctx.imageSmoothingQuality = 'high'
  ctx.clearRect(0, 0, ROOM.w, ROOM.h)
  ctx.drawImage(picture, 0, 0)
  const { y } = ROOM.rail
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const x of hangers) {
    for (const [color, width] of [['#2e2e2e', 13], ['#d9a05a', 6]]) {
      ctx.beginPath()
      ctx.moveTo(x, y + 46)
      ctx.lineTo(x + 38, y + 72)
      ctx.lineTo(x - 38, y + 72)
      ctx.closePath()
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(x, y + 46)
    ctx.lineTo(x, y + 14)
    ctx.arc(x + 9, y + 2, 13, Math.PI * 0.75, Math.PI * 2.1)
    ctx.strokeStyle = '#2e2e2e'
    ctx.lineWidth = 6
    ctx.stroke()
  }
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 190)
  g.addColorStop(0, 'rgb(40 12 20 / 0.5)')
  g.addColorStop(1, 'rgb(40 12 20 / 0)')
  ctx.save()
  ctx.translate(ROOM.origin.x + (CANVAS.w / 2) * ROOM.scale, ROOM.origin.y + (FIGURE.floor - (him ? 40 : 0)) * ROOM.scale)
  ctx.scale(1, 0.2)
  ctx.fillStyle = g
  ctx.fillRect(-190, -190, 380, 380)
  ctx.restore()
}

// The closet as it appears on every card: the same clothes, in their own colors.
const backdrops = new Map() // the latest one of each side
const ON_CARD = ['tiered-maxi', 'shirt-dress', 'crew-sweater', 'wrap-blouse', 'slip-midi', 'blazer']
const ON_HIS_CARD = ['track-top', 'suede-trucker', 'peak-blazer', 'rolled-shirt', 'chore-jacket', 'camp-shirt']
function cardRoom(decor, lookOf, him) {
  const key = JSON.stringify(decor)
  if (backdrops.get(him)?.key === key) return backdrops.get(him).picture
  const picture = (async () => {
    const c = makeCanvas(ROOM.w, ROOM.h)
    const ctx = c.getContext('2d')
    await drawRoom(ctx, decor, ROOM.rail.at, him)
    const { rail } = ROOM
    for (const [i, id] of (him ? ON_HIS_CARD : ON_CARD).entries()) {
      const layer = await dressed(ITEMS.get(id), lookOf(id))
      if (layer) putPiece(ctx, layer, rail.at[i], rail.y + rail.drop, ...(await railSize(ITEMS.get(id))))
    }
    for (const [places, ids] of [[ROOM.hats, ['beret', 'ball-cap', 'bucket-hat']], [ROOM.bags, him ? ['sling-bag', 'leather-briefcase'] : ['canvas-tote', 'shoulder-bag']], [ROOM.shoes, him ? ['court-sneakers', 'penny-loafers'] : ['low-sneakers', 'pointed-heels']]])
      for (const [i, [x, bottom, w, h]] of places.slice(0, ids.length).entries()) {
        const layer = await dressed(ITEMS.get(ids[i]), lookOf(ids[i]), true)
        if (!layer) continue
        const k = Math.min(w / layer.art.main.w, h / layer.art.main.h)
        putPiece(ctx, layer, x, bottom - layer.art.main.h * k, k)
      }
    return c
  })()
  backdrops.set(him, { key, picture })
  return picture
}

const places = new Map() // the latest two
/** The picture of a place (scenes.js), or null. */
export function scenePicture(file) {
  const path = `scenes/${file}`
  if (!places.has(path)) {
    if (places.size > 1) places.delete(places.keys().next().value)
    places.set(path, fetch(`${ROOT}${path}`).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.blob()
    }).then(createImageBitmap).catch((err) => {
      console.warn(`Scene is missing or unreadable: public/wardrobe/${path} (${err.message})`)
      places.delete(path)
      return null
    }))
  }
  return places.get(path)
}

/** Paints someone for a scene, in moving layers too if there are any. Returns how low their feet are. */
export async function drawActor(canvas, person, worn, lookOf, living = null) {
  const layers = await figure({ who: person.who, hair: person.hair, dye: person.dye, skin: person.skin, shape: person.shape }, worn, lookOf)
  const { shape } = paintFigure(canvas.getContext('2d'), layers, worn, lookOf, living?.ctx)
  const lids = layers['avatar/lids']
  living?.show({ eyes: lids ? { ...lids, place: facePlace(shape), behind: !!worn.glasses } : null, isHim: isHim(person.who), fresh: false })
  return feet(canvas)
}
/**
 * The figure taken apart for walking (walk.js): what is behind; the legs, with and
 * without trousers; the clothes and arms, with no legs under them; the clothes alone;
 * the head, also with its eyes closed; and the bag.
 */
export async function drawParts(person, worn, lookOf) {
  const layers = await figure(person, worn, lookOf)
  const sheet = () => makeCanvas(CANVAS.w, CANVAS.h)
  const him = isHim(person.who)
  const trousers = longLegs(worn)
  const shod = ['shoes', 'legwear']
  const pick = (from, keep) => Object.fromEntries(Object.entries(from).filter(([k]) => keep(k)))
  const paint = (keep, split, change) => {
    const c = sheet()
    paintFigure(c.getContext('2d'), { ...pick(layers, (k) => k === 'who' || k === 'skin' || k === 'shape' || keep(k)), ...change }, pick(worn, keep), lookOf, split)
    return c
  }
  const bare = paint((k) => k === 'avatar/body' || shod.includes(k))
  const legs = trousers ? paint((k) => k === 'avatar/body' || k === 'bottom' || shod.includes(k)) : bare
  const b = layers['avatar/body']
  const body = sheet()
  const t = body.getContext('2d')
  put(t, b.canvas, b)
  t.globalCompositeOperation = 'destination-out'
  t.fill(new Path2D(him ? 'M318 1010H692V1290H1000V2240H0V1290H318Z' : 'M408 1040H640L652 1130H1000V2240H0V1130H408Z'))
  // Of trousers the hips stay with the body, and fade into the legs.
  let hips = null
  if (trousers && layers.bottom) {
    const fade = (from, at) => {
      const c = sheet()
      const u = c.getContext('2d')
      put(u, from, at)
      const g = u.createLinearGradient(0, 1060, 0, 1150)
      g.addColorStop(0, 'rgb(0 0 0 / 0)')
      g.addColorStop(1, 'rgb(0 0 0 / 1)')
      u.globalCompositeOperation = 'destination-out'
      u.fillStyle = g
      u.fillRect(0, 1060, CANVAS.w, CANVAS.h)
      return c
    }
    const all = { x: 0, y: 0, w: CANVAS.w, h: CANVAS.h }
    const { art, main } = layers.bottom
    const detail = art.detail && fade(art.detail.canvas, art.detail)
    const c = fade(main, art.main)
    hips = { ...layers.bottom, main: c, art: { ...art, main: { ...all, canvas: c }, ...(detail && { detail: { ...all, canvas: detail } }) } }
  }
  const change = { 'avatar/body': { ...b, x: 0, y: 0, w: CANVAS.w, h: CANVAS.h, canvas: body }, ...(hips && { bottom: hips }) }
  const upper = (k) => !shod.includes(k)
  const split = Object.fromEntries(['hair', 'behind', 'body', 'head', 'bag', 'shut'].map((k) => [k, sheet().getContext('2d')]))
  paint(upper, split, change)
  const alone = paint((k) => upper(k) && !k.startsWith('avatar/') && k !== 'bag' && !HEADWEAR.has(k), null, hips && { bottom: hips })
  // Under trousers the foot begins at the hem.
  const foot = trousers && layers.bottom ? layers.bottom.art.main.y + layers.bottom.art.main.h - 40 : 0
  // A cape has no sleeves that could swing.
  const cape = /\bcape\b/i.test(ITEMS.get(worn.outer)?.name ?? '')
  return { him, shape: inClothes(layers.shape, hidesLegs(worn, layers), overOf(worn), looksLeft(layers.who)), cape, trousers, foot, legs, bare, alone, blinks: !!layers['avatar/lids'], ...Object.fromEntries(Object.entries(split).map(([k, c]) => [k, c.canvas])) }
}
// The lowest paint near the middle: the shoes, and not a train or a long coat behind them.
function feet(canvas) {
  const k = 10
  const small = makeCanvas(CANVAS.w / k, CANVAS.h / k)
  const ctx = small.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(canvas, 0, 0, small.width, small.height)
  const { data, width, height } = ctx.getImageData(0, 0, small.width, small.height)
  for (let y = height - 1; y > height / 2; y--) for (let x = 38; x < 62; x++) if (data[(y * width + x) * 4 + 3] > 120) return (y + 0.7) * k
  return FIGURE.floor
}

/** Paints the figure in a scene into a rectangle, for a card. */
export async function drawInScene(ctx, { x, y, w, h }, person, worn, lookOf, { file, far, near, card: [floor, top] }) {
  const [place, layers] = await Promise.all([scenePicture(file), figure(person, worn, lookOf)])
  if (!place) return false
  const doll = makeCanvas(CANVAS.w, CANVAS.h)
  paintFigure(doll.getContext('2d'), layers, worn, lookOf)
  const foot = feet(doll)
  const k = w / place.width
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(place, 0, top, place.width, h / k, x, y, w, h)
  const s = ((floor - far) / (near - far)) * 0.56 * k
  const [mid, down] = [x + w / 2, y + (floor - top) * k]
  ctx.save()
  ctx.translate(mid, down)
  ctx.scale(1, 0.13)
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 250 * s)
  shade.addColorStop(0, 'rgb(50 20 30 / 0.5)')
  shade.addColorStop(1, 'rgb(50 20 30 / 0)')
  ctx.fillStyle = shade
  ctx.fillRect(-300 * s, -300 * s, 600 * s, 600 * s)
  ctx.restore()
  ctx.drawImage(doll, mid - 500 * s, down - foot * s, CANVAS.w * s, CANVAS.h * s)
  return true
}

/** Paints the figure in the closet into a rectangle, for a card. */
export async function drawPortrait(ctx, { x, y, w, h }, person, worn, lookOf, defaultLook, decor) {
  const [scene, layers] = await Promise.all([cardRoom(decor, defaultLook, isHim(person.who)), figure(person, worn, lookOf)])
  const doll = makeCanvas(CANVAS.w, CANVAS.h)
  paintFigure(doll.getContext('2d'), layers, worn, lookOf)
  const k = h / 1850
  const [left, top] = [ROOM.w / 2 - w / k / 2, ROOM.origin.y - 20]
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(scene, left, top, w / k, h / k, x, y, w, h)
  ctx.drawImage(doll, x + (ROOM.origin.x - left) * k, y + (ROOM.origin.y - top) * k, CANVAS.w * ROOM.scale * k, CANVAS.h * ROOM.scale * k)
}
