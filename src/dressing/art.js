// Loads the PNG slots and tints them. One grey drawing gives every color.
import { CANVAS, DRAW_ORDER, FABRICS, ITEMS, PRINTS, ROOM } from './catalog.js'
import { rgb } from './color.js'

const ROOT = `${import.meta.env.BASE_URL}wardrobe/`
const NEUTRAL = 220 // this grey in a drawing becomes exactly the chosen color
const files = new Map()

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
// Other canvas sizes are fine as long as they keep the 1000:1800 shape.
function crop(img) {
  const k = CANVAS.w / img.width
  let [x0, y0, x1, y1] = [img.width, img.height, -1, -1]
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++)
      if (img.data[(y * img.width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  if (x1 < 0) return null
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
  const canvas = makeCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.putImageData(img, -x0, -y0)
  return { x: x0 * k, y: y0 * k, w: w * k, h: h * k, data: ctx.getImageData(0, 0, w, h), canvas }
}

function load(path, read) {
  if (!files.has(path)) {
    files.set(path, pixels(path).then(read, (err) => {
      console.warn(`Art slot is empty or unreadable: public/wardrobe/${path}.png (${err.message})`)
      files.delete(path) // allow another try
      return null
    }))
  }
  return files.get(path)
}
const drawing = (path) => load(path, crop)

/** All drawings for an item, or null if its main PNG is missing. */
export async function itemArt(item) {
  const [main, detail, back] = await Promise.all([
    drawing(`items/${item.id}`),
    item.detail ? drawing(`items/${item.id}.detail`) : null,
    item.back ? drawing(`items/${item.id}.back`) : null,
    ...item.fabrics.filter((f) => FABRICS[f].texture).map((f) => load(`fabrics/${FABRICS[f].texture}`, (t) => t)),
  ])
  return main && { main, detail, back }
}

function tint(art, look, texture, print) {
  const fabric = FABRICS[look.fabric]
  const color = rgb(look.color, look.shade)
  const dark = 1 - (color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11) / 255
  // Look-up table: drawn grey -> finished color.
  const lut = new Uint8ClampedArray(256 * 3)
  for (let v = 0; v < 256; v++) {
    const t = Math.max(0, 1 + (v / NEUTRAL - 1) * fabric.contrast)
    for (let i = 0; i < 3; i++) {
      const lit = t <= 1 ? color[i] * t : color[i] + (255 - color[i]) * Math.min(1, (t - 1) * 1.6 * fabric.gloss)
      // A little sheen keeps folds visible on near-black clothes.
      lut[v * 3 + i] = lit + 46 * dark ** 3 * t ** 3
    }
  }
  // White marks would vanish on pale cloth, so those prints turn dark there.
  const swap = print && PRINTS[look.print].flip && dark < 0.3
  const { width, height, data } = art.data
  const out = new ImageData(width, height)
  const grain = texture ? fabric.grain * 0.7 : 0
  for (let y = 0, p = 0; y < height; y++) {
    const row = texture ? (y % texture.height) * texture.width : 0
    for (let x = 0; x < width; x++, p += 4) {
      if (!data[p + 3]) continue
      let v = data[p]
      if (grain) v = Math.max(0, Math.min(255, v + (texture.data[(row + (x % texture.width)) * 4] - 128) * grain))
      const o = (v | 0) * 3
      out.data[p] = lut[o]
      out.data[p + 1] = lut[o + 1]
      out.data[p + 2] = lut[o + 2]
      if (print) {
        const q = ((y % print.height) * print.width + (x % print.width)) * 4
        const a = print.data[q + 3] / 255
        // The print takes the garment's folds and outlines too.
        const t = Math.min(1, Math.max(0, 1 + (v / NEUTRAL - 1) * fabric.contrast))
        if (a) for (let i = 0; i < 3; i++) out.data[p + i] += ((swap ? 45 : print.data[q + i]) * t - out.data[p + i]) * a
      }
      out.data[p + 3] = data[p + 3] * (fabric.alpha ?? 1)
    }
  }
  const c = makeCanvas(width, height)
  c.getContext('2d').putImageData(out, 0, 0)
  return c
}

// The latest tinted canvases per item, reused until its look changes.
const tinted = new Map()
async function dressed(item, look) {
  const art = await itemArt(item)
  if (!art) return null
  const key = `${look.color}|${look.shade}|${look.fabric}|${look.print}`
  let hit = tinted.get(item.id)
  if (hit?.key !== key) {
    const { texture } = FABRICS[look.fabric]
    const tex = texture ? await load(`fabrics/${texture}`, (t) => t) : null
    const print = look.print === 'plain' ? null : await load(`prints/${look.print}`, (t) => t)
    hit = { key, art, main: tint(art.main, look, tex, print), back: art.back && tint(art.back, look, null) }
    tinted.set(item.id, hit)
  }
  return hit
}

const put = (ctx, canvas, a) => ctx.drawImage(canvas, a.x, a.y, a.w, a.h)

/** The part of the 1000 x 1800 canvas an item covers. */
export async function itemBox(item) {
  const art = await itemArt(item)
  if (!art) return null
  const { x, y, w, h } = art.main
  return { x, y, w, h }
}

/** Draws the whole figure. Stale calls are dropped so the last look wins. */
let ticket = 0
let shown = [] // front to back, for finding what was tapped
export async function drawAvatar(canvas, who, worn, lookOf) {
  const mine = ++ticket
  const layers = {}
  await Promise.all([
    ...Object.entries(worn).map(async ([slot, id]) => {
      layers[slot] = await dressed(ITEMS.get(id), lookOf(id))
    }),
    ...['hair-back', 'body', 'head'].map(async (f) => {
      layers[`avatar/${f}`] = await drawing(`avatar/${who}/${f}`)
    }),
    drawing('avatar/tuck-mask').then((m) => { layers['avatar/tuck-mask'] = m }),
  ])
  if (mine !== ticket) return
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, CANVAS.w, CANVAS.h)
  const hits = []
  const tuck = worn.top && worn.bottom && !lookOf(worn.top).over
  for (const step of DRAW_ORDER) {
    if (step.startsWith('avatar/')) {
      if (layers[step]) put(ctx, layers[step].canvas, layers[step])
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
    if (part === 'tucked') {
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
      ctx.drawImage(c, 0, 0)
    } else {
      put(ctx, layer.main, layer.art.main)
      if (layer.art.detail) put(ctx, layer.art.detail.canvas, layer.art.detail)
    }
    hits.unshift({ id: worn[slot], art: layer.art.main })
  }
  shown = hits
}

/** Which worn item is painted at this point of the canvas, if any. */
export function itemAt(x, y) {
  return shown.find(({ art }) => {
    const px = Math.floor(((x - art.x) / art.w) * art.data.width)
    const py = Math.floor(((y - art.y) / art.h) * art.data.height)
    return px >= 0 && py >= 0 && px < art.data.width && py < art.data.height && art.data.data[(py * art.data.width + px) * 4 + 3] > 8
  })?.id
}

/** Draws one item, centred, into a thumbnail canvas. */
export async function drawThumb(canvas, item, look) {
  const key = (canvas.dataset.key = `${item.id}|${look.color}|${look.shade}|${look.fabric}|${look.print}`)
  const layer = await dressed(item, look)
  if (canvas.dataset.key !== key) return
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
}

/** Draws a character's face into a small round button. */
export async function drawFace(canvas, who) {
  const parts = await Promise.all(['hair-back', 'body', 'head'].map((f) => drawing(`avatar/${who}/${f}`)))
  const ctx = canvas.getContext('2d')
  const k = canvas.width / 400
  ctx.setTransform(k, 0, 0, k, -300 * k, -10 * k)
  ctx.imageSmoothingQuality = 'high'
  for (const p of parts) if (p) put(ctx, p.canvas, p)
}

/** Draws an item into any scene. place() turns its size into {x, y, sx, sy}. */
async function drawPiece(ctx, item, look, place) {
  const layer = await dressed(item, look)
  if (!layer) return
  const { main, back, detail } = layer.art
  const { x, y, sx, sy } = place(main)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  ctx.translate(-main.x - main.w / 2, -main.y)
  if (back) put(ctx, layer.back, back)
  put(ctx, layer.main, main)
  if (detail) put(ctx, detail.canvas, detail)
  ctx.restore()
}

/** Paints the closet, filled with the clothes that are not being worn. */
export async function drawRoom(canvas, worn, lookOf, isCustom) {
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const room = await load(ROOM.image, (img) => {
    const c = makeCanvas(img.width, img.height)
    c.getContext('2d').putImageData(img, 0, 0)
    return c
  })
  ctx.clearRect(0, 0, ROOM.w, ROOM.h)
  if (room) ctx.drawImage(room, 0, 0, ROOM.w, ROOM.h)

  // Pieces the player has restyled come first, then a spread of the others.
  const pool = (...slots) => {
    const free = [...ITEMS.values()].filter((it) => slots.includes(it.slot) && worn[it.slot] !== it.id)
    const own = free.filter((it) => isCustom(it.id))
    const rest = free.filter((it) => !isCustom(it.id)).map((it, i) => [(i * 5) % 7, i, it]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((r) => r[2])
    return [...own, ...rest]
  }
  const { rail } = ROOM
  const hung = pool('outer', 'top', 'dress')
  // Own pieces go nearest the figure, where they show best.
  const spots = [...rail.at].sort((a, b) => Math.abs(a - ROOM.w / 2) - Math.abs(b - ROOM.w / 2))
  const pairs = spots.map((x, i) => [x, hung[i]]).filter((p) => p[1]).reverse()
  for (const [x, it] of pairs) {
    await drawPiece(ctx, it, lookOf(it.id), () => ({ x, y: rail.y + rail.drop, sx: rail.scale * rail.squash, sy: rail.scale }))
    ctx.beginPath()
    ctx.moveTo(x, rail.y + rail.drop + 8)
    ctx.lineTo(x, rail.y + 14)
    ctx.arc(x + 9, rail.y + 2, 13, Math.PI * 0.75, Math.PI * 2.1)
    ctx.strokeStyle = '#2e2e2e'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.stroke()
  }
  for (const slot of ['hats', 'bags', 'shoes']) {
    const list = pool({ hats: 'hat', bags: 'bag', shoes: 'shoes' }[slot])
    for (const [i, [x, bottom, w, h]] of ROOM[slot].entries())
      if (list[i]) await drawPiece(ctx, list[i], lookOf(list[i].id), (a) => { const k = Math.min(w / a.w, h / a.h); return { x, y: bottom - a.h * k, sx: k, sy: k } })
  }

  // The figure's shadow on the floor.
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 190)
  g.addColorStop(0, 'rgb(40 12 20 / 0.5)')
  g.addColorStop(1, 'rgb(40 12 20 / 0)')
  ctx.save()
  ctx.translate(ROOM.origin.x + CANVAS.w / 2, ROOM.origin.y + 1716)
  ctx.scale(1, 0.2)
  ctx.fillStyle = g
  ctx.fillRect(-190, -190, 380, 380)
  ctx.restore()
}
