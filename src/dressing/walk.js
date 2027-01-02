// A walk for a figure that was painted standing still. Its picture is taken apart
// (drawParts in art.js) and every piece is bent along joints: two legs, the arms, the
// hips and shoulders, which turn against each other, and hair and hems, which follow.
import { CANVAS } from './catalog.js'
import { makeCanvas } from './art.js'
import { onShape } from './shape.js'

const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t) }
const ramp = (a, b, v) => ease((v - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t

// Joints in the picture: hip, knee, ankle, toe. Her nearer leg covers the other one, so
// the other one is the same leg mirrored, a little darker. mirror: around this line.
const HER = {
  legs: [
    { cut: [[526, 980], [527, 1100], [524, 1300], [512, 1400], [505, 1480], [487, 1600], [476, 1720], [473, 1850], [472, 1960], [466, 2040], [462, 2240], [660, 2240], [660, 1115], [650, 980]], from: [[585, 1040], [530, 1480], [490, 1960], [492, 2145]], stand: [[585, 1040], [530, 1480], [490, 1960], [492, 2145]], land: 510, out: 14 },
    { mirror: 520, from: [[455, 1040], [510, 1480], [550, 1960], [548, 2145]], stand: [[464, 1040], [484, 1480], [457, 1960], [452, 2092]], land: 528, out: -14 },
  ],
  arms: [{ cut: [[600, 470], [600, 600], [616, 650], [622, 700], [633, 800], [648, 900], [659, 960], [656, 1060], [666, 1088], [670, 1130], [760, 1130], [760, 470]], at: [612, 540], elbow: [646, 800], hand: [690, 1085], side: 1 }],
  hip: 950, waist: 780, chest: 600, neck: 450, middle: 520, floor: 2145,
  sway: 21, tilt: 4.2, shoulders: 2.6, bob: 9, lift: 66, swing: 8, pace: 0.56,
}
const HIM = {
  legs: [
    { cut: [[505, 1000], [505, 2240], [780, 2240], [780, 1320], [697, 1300], [692, 1000]], from: [[605, 1080], [612, 1500], [640, 1960], [648, 2115]], stand: [[605, 1080], [612, 1500], [640, 1960], [648, 2115]], land: 572, out: 10 },
    { cut: [[505, 1000], [505, 2240], [230, 2240], [230, 1320], [313, 1300], [318, 1000]], from: [[405, 1080], [398, 1500], [372, 1960], [362, 2115]], stand: [[405, 1080], [398, 1500], [372, 1960], [362, 2115]], land: 438, out: -10 },
  ],
  arms: [
    { cut: [[668, 440], [664, 640], [690, 800], [704, 940], [706, 1090], [696, 1300], [860, 1300], [860, 440]], at: [735, 520], elbow: [765, 830], hand: [745, 1230], side: 1 },
    { cut: [[338, 440], [342, 640], [318, 800], [302, 940], [301, 1090], [312, 1300], [150, 1300], [150, 440]], at: [270, 520], elbow: [240, 830], hand: [265, 1230], side: -1 },
  ],
  hip: 1000, waist: 830, chest: 600, neck: 400, middle: 505, floor: 2115,
  sway: 11, tilt: 1.8, shoulders: 2.6, bob: 9, lift: 58, swing: 9, pace: 0.55,
}

// The joints and cutting lines on a body of another shape.
const shaped = new Map()
function jointsOf(him, shape) {
  const as = him ? HIM : HER
  if (!shape) return as
  if (!shaped.has(shape)) {
    const to = (p) => onShape(shape, ...p)
    const high = (k) => to([as.middle, as[k]])[1]
    shaped.set(shape, {
      ...as,
      hip: high('hip'), waist: high('waist'), chest: high('chest'), neck: high('neck'),
      legs: as.legs.map((l) => ({ ...l, ...(l.cut && { cut: l.cut.map(to) }), ...(l.mirror && { mirror: to([l.mirror, 1480])[0] }), from: l.from.map(to), stand: l.stand.map(to) })),
      arms: as.arms.map((a) => ({ ...a, cut: a.cut.map(to), at: to(a.at), elbow: to(a.elbow), hand: to(a.hand) })),
    })
  }
  return shaped.get(shape)
}

/* ---------- the walk ---------- */

const STANCE = 0.6 // the part of a full cycle that a foot is on the ground
// Where one foot is: ahead from 1 (in front) to -1 (behind), up off the ground, heel raised.
function footAt(p) {
  p = ((p % 1) + 1) % 1
  if (p < STANCE) {
    const t = p / STANCE
    return { ahead: 1 - 2 * t, up: 0, heel: ramp(0.72, 1, t), toe: 1 - ramp(0, 0.16, t), bend: 0.12 * Math.sin(t * Math.PI) + 0.45 * ramp(0.75, 1, t), swing: 0 }
  }
  const t = (p - STANCE) / (1 - STANCE)
  return { ahead: -1 + 2 * ease(t), up: Math.sin(t * Math.PI) ** 0.9, heel: 1 - ramp(0.25, 0.8, t), toe: ramp(0.7, 1, t), bend: 0.45 + 0.55 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.8) - 0.45 * ramp(0.6, 1, t), swing: Math.sin(t * Math.PI) }
}

/**
 * The pose at a moment. phase: in full cycles, two steps each. much: 0 standing as
 * painted to 1 walking. stride: how far a foot goes ahead, in canvas units. pose: 0 to 1,
 * the hip pushed out at the end of the runway.
 */
export function poseAt(g, phase, much, stride, pose = 0) {
  const sway = Math.cos(TAU * (phase - STANCE / 2)) * much
  const late = Math.cos(TAU * (phase - STANCE / 2 - 0.11)) * much
  const later = Math.cos(TAU * (phase - STANCE / 2 - 0.2)) * much
  const bob = -Math.cos(2 * TAU * (phase - STANCE / 2)) * g.bob * much
  const hipX = sway * g.sway + pose * g.sway * 1.15
  const tilt = (-(sway * g.tilt) - pose * g.tilt * 0.9) * Math.PI / 180
  const turn = ((sway * g.shoulders) + pose * g.shoulders * 0.8) * Math.PI / 180
  const legs = g.legs.map((leg, i) => {
    const f = footAt(phase + i * 0.5)
    const [H, K, A, T] = leg.stand
    // The hip moves with the pelvis.
    const rx = H[0] - g.middle
    const hip = [g.middle + hipX + rx * Math.cos(tilt) - (H[1] - g.hip) * Math.sin(tilt), H[1] + bob + rx * Math.sin(tilt)]
    const near = 1 + f.ahead * stride * 0.00055
    const ground = g.floor + f.ahead * stride
    const foot = (T[1] - A[1]) * near * (1 - 0.2 * f.toe + 0.13 * f.heel)
    const toe = [mix(g.middle, leg.land, near) + leg.out * f.swing * 2.2, ground - f.up * g.lift]
    const ankle = [toe[0] + (A[0] - T[0]) * 0.4, toe[1] - foot - f.heel * 14]
    // A bent knee comes forward: the thigh looks shorter, and the shin goes away behind it.
    const whole = ankle[1] - hip[1]
    const down = (K[1] - H[1]) / (A[1] - H[1])
    const knee = [mix(hip[0], ankle[0], down) + K[0] - mix(H[0], A[0], down) + leg.out * (0.4 + f.bend * 0.9), hip[1] + whole * (down + 0.055 * f.bend)]
    const walk = [hip, knee, ankle, toe]
    const still = [hip, [K[0] + hipX * 0.45, K[1]], A, T]
    return { at: walk.map((q, j) => [mix(still[j][0], q[0], much), mix(still[j][1], q[1], much)]), size: mix(1, near, much), ahead: f.ahead * much, bend: f.bend * much }
  })
  return { sway, late, later, bob, hipX, tilt, turn, legs, phase, much, pose, stride }
}

/* ---------- bending the pieces ---------- */

const spin = (x, y, cx, cy, a) => { const [c, s] = [Math.cos(a), Math.sin(a)]; return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c] }

// Hips, waist, chest and neck, one flowing into the other.
function torso(g, m, x, y) {
  const w = ramp(g.waist + 90, g.waist - 130, y) // 0 at the hips, 1 at the chest
  const up = ramp(g.chest, g.neck, y)
  const [hx, hy] = spin(x, y, g.middle, g.hip, m.tilt)
  const [cx, cy] = spin(x, y, g.middle, g.chest, m.turn * (1 - up * 0.75))
  return [mix(hx + m.hipX, cx + m.hipX * 0.3, w), mix(hy, cy, w) + m.bob]
}
function cloth(g, m, x, y, hem, wide) {
  const at = torso(g, m, x, y)
  const s = clamp((y - g.hip) / Math.max(1, hem - g.hip))
  if (!s) return at
  const long = clamp((hem - g.hip) / 1000)
  // Below the hips it hangs: it straightens up again, and swings a moment later.
  const drop = s ** 1.4
  at[0] += -Math.sin(m.tilt) * -(y - g.hip) * 0.85 * s - m.hipX * 0.55 * drop * long
  at[0] += m.later * (10 + 24 * long) * drop * wide + Math.sin(TAU * m.phase - s * 3 + x * 0.006) * 11 * long * drop * m.much
  // The leg in front pushes it forward, which is down in the picture.
  for (const leg of m.legs) {
    const [kx, ky] = leg.at[1]
    const push = Math.exp(-(((x - kx) / 95) ** 2)) * ramp(g.hip, Math.min(hem, ky), y)
    at[1] += push * Math.max(0, leg.ahead) * m.stride * 0.42 * (0.45 + 0.55 * long)
    at[0] += push * Math.max(0, leg.ahead) * (x - kx) * 0.1
  }
  return at
}
function legPoint(leg, pose, x, y) {
  const S = leg.from
  const P = pose.at
  const i = y < S[1][1] ? 0 : y < S[2][1] ? 1 : 2
  const t = (y - S[i][1]) / (S[i + 1][1] - S[i][1])
  const angle = (Q, j) => Math.atan2(Q[j + 1][0] - Q[j][0], Q[j + 1][1] - Q[j][1])
  const change = (j) => angle(S, j) - angle(P, j)
  // Around a joint the direction changes gradually.
  let a = change(i)
  if (t < 0.22 && i) a = mix((change(i - 1) + a) / 2, a, ease(t / 0.22))
  if (t > 0.78 && i < 2) a = mix(a, (change(i + 1) + a) / 2, ease((t - 0.78) / 0.22))
  const c = mix(S[i][0], S[i + 1][0], t)
  const [cx, cy] = [mix(P[i][0], P[i + 1][0], t), mix(P[i][1], P[i + 1][1], t)]
  const low = i === 0 ? 0 : i === 1 ? t : 1
  const d = (x - c) * mix(1, pose.size, low)
  return [cx + d * Math.cos(a), cy + d * Math.sin(a)]
}
function armPoint(g, m, arm, x, y) {
  const at = torso(g, m, x, y)
  const free = ramp(arm.at[1] - 40, arm.at[1] + 170, y)
  if (!free) return at
  // It swings with the opposite leg. Seen from the front that is a little in and
  // out, and longer when it comes forward.
  const forward = -m.legs[arm.side > 0 ? 0 : 1].ahead
  const [ax, ay] = torso(g, m, ...arm.at)
  const a = arm.side * (forward > 0 ? forward * 0.8 : forward * 0.45) * g.swing * Math.PI / 180
  const s = clamp((y - arm.at[1]) / (arm.hand[1] - arm.at[1]), 0, 1.1)
  const bend = ramp(arm.elbow[1] - 90, arm.elbow[1] + 90, y) * Math.max(0, forward) * arm.side * 9 * Math.PI / 180
  let [px, py] = [ax + (x - arm.at[0]), ay + (y - arm.at[1]) * (1 + forward * 0.035 * s)]
  const [ex, ey] = [ax + arm.elbow[0] - arm.at[0], ay + arm.elbow[1] - arm.at[1]]
  ;[px, py] = spin(px, py, ex, ey, bend)
  ;[px, py] = spin(px, py, ax, ay, a)
  return [mix(at[0], px, free), mix(at[1], py, free)]
}
function headPoint(g, m, x, y, long) {
  // It stays level while everything under it moves, and looks where it is going.
  const [nx, ny] = torso(g, m, g.middle, g.neck)
  const [hx, hy] = spin(x + nx - g.middle, y + ny - g.neck, nx, ny, m.turn * 0.35 - m.pose * 0.03)
  const s = clamp((y - g.neck + 40) / 500)
  return [hx - m.late * 30 * s ** 1.3 * long, hy + (s ? Math.sin(2 * TAU * m.phase - 1) * 9 * s * m.much : 0)]
}

/* ---------- drawing ---------- */

const VERTEX = 'attribute vec2 at;attribute vec2 uv;uniform vec4 to;uniform vec2 room;varying vec2 v;void main(){v=uv;vec2 p=(at*to.z+to.xy)/room;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}'
const FRAGMENT = 'precision mediump float;varying vec2 v;uniform sampler2D pic;uniform float dark;uniform float seen;void main(){vec4 c=texture2D(pic,v);gl_FragColor=vec4(c.rgb*dark,c.a)*seen;}'
const CELL = 28

const STEP = 5
function thumb(c) {
  const small = makeCanvas(CANVAS.w / STEP, CANVAS.h / STEP)
  const t = small.getContext('2d', { willReadFrequently: true })
  t.drawImage(c, 0, 0, small.width, small.height)
  return t.getImageData(0, 0, small.width, small.height)
}
const outline = (points) => new Path2D(`M${points.map((p) => p.join(' ')).join('L')}Z`)
/** Whether clothes go across from the body to the arm, so that it cannot swing on its own. */
function joined(alone, { cut, side }) {
  const { data, width } = thumb(alone)
  const has = (x, y) => data[(Math.round(y / STEP) * width + Math.round(x / STEP)) * 4 + 3] > 120
  const line = cut.filter((p) => p !== cut.at(-1) && p !== cut.at(-2))
  let n = 0
  for (let i = 0; i < line.length - 1; i++) for (let y = Math.max(720, line[i][1]); y < line[i + 1][1]; y += 10) {
    const x = mix(line[i][0], line[i + 1][0], (y - line[i][1]) / (line[i + 1][1] - line[i][1]))
    if ([-12, 0, 12].every((d) => has(x + d * side, y))) n++
  }
  return n > 5
}

/** Whether his coat goes down past his hands. Then the arms hang and swing with it. */
function long(alone) {
  const { data, width } = thumb(alone)
  let n = 0
  for (let y = 1260; y < 1300; y += STEP) for (let x = 700; x < 860; x += STEP) if (data[((y / STEP) * width + x / STEP) * 4 + 3] > 120) n++
  return n > 20
}
/** His arm's cutting line, moved to the middle of the gap between arm and body where there is one. */
function between(picture, arm) {
  const { data, width } = thumb(picture)
  const has = (x, y) => data[(Math.round(y / STEP) * width + Math.round(x / STEP)) * 4 + 3] > 40
  const edge = arm.cut.slice(0, -2)
  const line = []
  for (let y = edge[0][1]; y <= edge.at(-1)[1]; y += 20) {
    const i = Math.max(0, edge.findIndex((p) => p[1] > y) - 1)
    const [a, b] = y >= edge.at(-1)[1] ? edge.slice(-2) : [edge[i], edge[i + 1]]
    const x = mix(a[0], b[0], (y - a[1]) / (b[1] - a[1]))
    let best = null
    // First toward the body: on the other side it could be a gap between his fingers.
    for (const way of [-arm.side, arm.side]) for (let d = 0; d <= 45 && best === null; d += STEP) if (y > 600 && !has(x + d * way, y)) best = x + d * way
    if (best !== null) {
      let [l, r] = [best, best]
      while (l > best - 70 && !has(l - STEP, y)) l -= STEP
      while (r < best + 70 && !has(r + STEP, y)) r += STEP
      best = (l + r) / 2
    }
    line.push([best ?? x, y])
  }
  return { ...arm, cut: [...line, ...arm.cut.slice(-2)] }
}

/** A see-through canvas that figures walk on. */
export function createRunway(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, code)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  const where = Object.fromEntries(['to', 'room', 'pic', 'dark', 'seen'].map((n) => [n, gl.getUniformLocation(program, n)]))
  const [at, uv] = ['at', 'uv'].map((n) => gl.getAttribLocation(program, n))
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)

  let veil = 1 // how much is seen of the one being drawn
  // One piece of the picture as a net of small squares.
  function piece(source, { cut, mirror } = {}) {
    let c = cut ? clipped(source, cut) : source
    if (mirror) {
      const f = makeCanvas(CANVAS.w, CANVAS.h)
      const t = f.getContext('2d')
      t.setTransform(-1, 0, 0, 1, mirror * 2, 0)
      t.drawImage(c, 0, 0)
      c = f
    }
    // Where there is paint, looked up in a small copy.
    const { data, width, height } = thumb(c)
    let [x0, y0, x1, y1] = [CANVAS.w, CANVAS.h, 0, 0]
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 2) { x0 = Math.min(x0, x * STEP); x1 = Math.max(x1, (x + 1) * STEP); y0 = Math.min(y0, y * STEP); y1 = Math.max(y1, (y + 1) * STEP) }
    if (x1 <= x0) return null
    x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(CANVAS.w, x1 + 6); y1 = Math.min(CANVAS.h, y1 + 6)
    const small = makeCanvas(x1 - x0, y1 - y0)
    small.getContext('2d').drawImage(c, -x0, -y0)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small)
    gl.generateMipmap(gl.TEXTURE_2D)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    const [nx, ny] = [Math.ceil((x1 - x0) / CELL), Math.ceil((y1 - y0) / CELL)]
    const points = []
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) points.push([x0 + ((x1 - x0) * i) / nx, y0 + ((y1 - y0) * j) / ny])
    const order = []
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; order.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1) }
    const [moving, fixed, index] = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()]
    gl.bindBuffer(gl.ARRAY_BUFFER, fixed)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points.flatMap(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)])), gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW)
    return { points, order, moving, fixed, index, texture, low: y1, wide: x1 - x0, spots: new Float32Array(points.length * 2) }
  }
  function paint(p, bend, place, dark = 1, seen = 1) {
    if (!p) return
    p.points.forEach(([x, y], i) => { const q = bend(x, y); p.spots[i * 2] = q[0]; p.spots[i * 2 + 1] = q[1] })
    gl.bindBuffer(gl.ARRAY_BUFFER, p.moving)
    gl.bufferData(gl.ARRAY_BUFFER, p.spots, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, p.fixed)
    gl.enableVertexAttribArray(uv)
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.index)
    gl.bindTexture(gl.TEXTURE_2D, p.texture)
    gl.uniform4f(where.to, ...place, 0)
    gl.uniform1f(where.dark, dark)
    gl.uniform1f(where.seen, seen * veil)
    gl.drawElements(gl.TRIANGLES, p.order.length, gl.UNSIGNED_SHORT, 0)
  }

  return {
    canvas,
    get lost() { return gl.isContextLost() },
    clear(room) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(where.room, room.w, room.h)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    /** Gets someone ready to walk. parts: from drawParts. */
    model(parts) {
      const g = jointsOf(parts.him, parts.shape)
      const near = g.legs[0].cut
      const swings = parts.him ? (parts.cape || long(parts.alone) ? [] : g.arms.map((arm) => between(parts.body, arm))) : g.arms.filter((arm) => !joined(parts.alone, arm))
      const arms = swings.map((arm) => piece(parts.body, { cut: arm.cut }))
      let rest = parts.body
      for (const arm of swings) {
        const c = makeCanvas(CANVAS.w, CANVAS.h)
        const t = c.getContext('2d')
        t.drawImage(rest, 0, 0)
        t.globalCompositeOperation = 'destination-out'
        t.fill(outline(arm.cut))
        // A narrow seam stays under the sleeve, so that nothing shows through when it swings.
        const seam = makeCanvas(CANVAS.w, CANVAS.h)
        const u = seam.getContext('2d')
        u.lineWidth = parts.him ? 20 : 5
        u.stroke(new Path2D(`M${arm.cut.filter((p) => p[1] < (parts.him ? 640 : 760)).slice(0, -1).map((p) => p.join(' ')).join('L')}`))
        u.globalCompositeOperation = 'source-in'
        u.drawImage(parts.alone, 0, 0)
        t.globalCompositeOperation = 'destination-over'
        t.drawImage(seam, 0, 0)
        rest = c
      }
      const body = piece(rest)
      const legs = g.legs.map((leg) => {
        if (!leg.mirror) return { leg, art: piece(parts.legs, { cut: leg.cut }) }
        if (parts.trousers) return { leg: { ...leg, from: leg.stand, mirror: 0 }, art: piece(behind(parts, near)) }
        // Under a long skirt the outside of the leg behind stays hidden.
        const inner = [[560, 980], [556, 1500], [590, 1760], [590, 2240], [400, 2240], [400, 980]].map((p) => (parts.shape ? onShape(parts.shape, ...p) : p))
        return { leg, art: piece(body.low > 1500 ? clipped(parts.legs, inner) : parts.legs, { cut: near, mirror: leg.mirror }) }
      })
      return { g, him: parts.him, trousers: parts.trousers, legs, swings, arms, body, head: piece(parts.head), shut: parts.blinks ? piece(parts.shut) : null, hair: piece(parts.hair), behind: piece(parts.behind), bag: piece(parts.bag) }
    },
    /** Forgets someone's pictures. */
    free(who) {
      for (const p of [who.body, who.head, who.shut, who.hair, who.behind, who.bag, ...who.arms, ...who.legs.map((l) => l.art)]) {
        if (!p) continue
        gl.deleteTexture(p.texture)
        for (const b of [p.moving, p.fixed, p.index]) gl.deleteBuffer(b)
      }
    },
    /** place: [x, y, scale] of the canvas's corner in the room. */
    draw(who, m, place, { closed = 0, seen = 1 } = {}) {
      veil = seen
      const { g, legs, swings } = who
      const hem = who.body.low
      paint(who.hair, (x, y) => headPoint(g, m, x, y, 1), place)
      paint(who.behind, (x, y) => cloth(g, m, x, y, Math.max(hem, who.behind.low), 1), place)
      // The arm goes with the opposite leg. One that swings back is behind the clothes.
      const back = swings.map((a) => m.legs[a.side > 0 ? 0 : 1].ahead > 0)
      const order = legs.map((l, i) => i).sort((a, b) => (m.much < 0.15 ? b - a : m.legs[a].ahead - m.legs[b].ahead || b - a))
      for (const i of order) paint(legs[i].art, (x, y) => legPoint(legs[i].leg, m.legs[i], x, y), place, (legs[i].leg.mirror ? 0.9 : 1) * (1 - (0.1 * m.legs[i].bend + 0.05 * Math.max(0, -m.legs[i].ahead)) * (who.trousers ? 0.4 : 1)))
      const swing = (i) => paint(who.arms[i], (x, y) => armPoint(g, m, swings[i], x, y), place)
      back.forEach((b, i) => b && swing(i))
      paint(who.body, (x, y) => cloth(g, m, x, y, hem, 1), place)
      back.forEach((b, i) => b || swing(i))
      const head = (x, y) => headPoint(g, m, x, y, g.arms.length > 1 ? 0.3 : 1)
      paint(who.head, head, place)
      if (closed) paint(who.shut, head, place, 1, closed)
      if (who.bag) paint(who.bag, swings.length ? (x, y) => armPoint(g, m, swings[0], x, y) : (x, y) => cloth(g, m, x, y, hem, 1), place)
    },
  }
}

const clipped = (source, points) => {
  const c = makeCanvas(CANVAS.w, CANVAS.h)
  const t = c.getContext('2d')
  t.drawImage(source, 0, 0)
  t.globalCompositeOperation = 'destination-in'
  t.fill(outline(points))
  return c
}
// Her other leg in trousers: its own cloth, on the mirrored foot of the nearer leg.
function behind({ legs, bare, foot }, near) {
  const c = makeCanvas(CANVAS.w, CANVAS.h)
  const t = c.getContext('2d')
  t.save()
  t.setTransform(-1, 0, 0, 1, 944, -53)
  t.drawImage(clipped(bare, near.map(([x, y]) => [x, Math.max(y, foot)])), 0, 0)
  t.restore()
  // A little more than what shows, for when the legs move apart.
  const edge = near.filter(([x, y]) => x < 540 && y < 1930)
  t.drawImage(clipped(legs, [...edge.map(([x, y]) => [x + 40, y]), [470, 1935], [462, 2240], [0, 2240], [0, 980]]), 0, 0)
  return c
}
