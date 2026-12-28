// Turns the player into an avatar in the style of the game. A photo is only used
// to choose the closest face, hair and colors from the game's own art. It is
// never stored, and the avatar can be changed by hand.
import { CHARACTERS as ALL, HAIR, HAIR_COLORS, SKINS } from './catalog.js'

// The faces for a photo avatar take any hairstyle and skin color. The men's cannot yet.
const CHARACTERS = ALL.filter((c) => !c.him)
import { drawFace, makeCanvas } from './art.js'
import { cleanPerson } from './cards.js'

// What sets the faces apart, for choosing one.
const FACES = {
  copper: 'green eyes, thin soft brows, light freckles, small smile, head tilted',
  fringe: 'big round green eyes, thick dark brows, many freckles, round face, facing forward',
  bun: 'almond hazel eyes, sharp dark brows, full lips, slim face',
  silver: 'wide brown eyes, straight black brows, full lips, round cheeks',
  raven: 'narrow almond eyes in light brown, soft arched brows, slim chin',
}
const STYLES = HAIR.filter((h) => h.id !== 'own' && h.id !== 'scarf')
const START = { who: 'silver', hair: 'waves', dye: 'brown', skin: 'golden' }

// Claude, where the page is allowed to ask. Null everywhere else.
let asking
const claude = () => (asking ??= Promise.resolve(window.claude?.use?.('sample')).then(async (ask) => (ask && (await ask.limits()).images ? ask : null)).catch(() => null))

/** Reads the photo into a canvas no larger than size. */
async function read(file, size) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight))
    const c = makeCanvas(img.naturalWidth * k, img.naturalHeight * k)
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height)
    return c
  } finally {
    URL.revokeObjectURL(url)
  }
}

const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const median = (px) => [0, 1, 2].map((i) => middle(px.map((p) => p[i])))
const nearest = (list, [r, g, b]) => list.reduce((best, s) => {
  const far = (c) => Math.hypot((c[0] - r) * 0.6, c[1] - g, (c[2] - b) * 0.6)
  return far(s.rgb) < far(best.rgb) ? s : best
}).id

/** Finds the face by skin color, then guesses skin and hair color. Runs on the phone. */
export function guess(photo) {
  const w = 120
  const h = Math.round((w * photo.height) / photo.width)
  const c = makeCanvas(w, h)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(photo, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)
  const at = (x, y) => [data[(y * w + x) * 4], data[(y * w + x) * 4 + 1], data[(y * w + x) * 4 + 2]]
  const isSkin = ([r, g, b]) => {
    const cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b
    const cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b
    return r > 45 && cb > 77 && cb < 130 && cr > 135 && cr < 175
  }
  // The middle of the picture counts most.
  const skin = []
  for (let y = Math.round(h * 0.12); y < h * 0.75; y++)
    for (let x = Math.round(w * 0.2); x < w * 0.8; x++) if (isSkin(at(x, y))) skin.push([x, y])
  if (skin.length < w * h * 0.02) return { spot: { x: 0.5, y: 0.42, r: 0.4 } }
  const cx = middle(skin.map((p) => p[0]))
  const rows = new Array(h).fill(0)
  for (const [x, y] of skin) if (Math.abs(x - cx) < w * 0.12) rows[y]++
  const top = Math.max(0, rows.findIndex((n) => n > w * 0.1))
  const cy = middle(skin.filter((p) => Math.abs(p[0] - cx) < w * 0.2).map((p) => p[1]))
  const reach = Math.max(8, cy - top)
  const tones = skin.filter(([x, y]) => Math.abs(x - cx) < reach * 0.7 && Math.abs(y - cy) < reach * 0.7).map(([x, y]) => at(x, y))
  // The hair is just above the face. Blonde hair can pass for skin; then only
  // the wall is above it, and it is the top of what was found.
  const wall = median([[2, 2], [w - 3, 2], [2, h >> 2], [w - 3, h >> 2]].map(([x, y]) => at(x, Math.min(y, h - 1))))
  const isWall = (p) => Math.hypot(p[0] - wall[0], p[1] - wall[1], p[2] - wall[2]) < 45
  let hair = []
  for (let y = Math.max(0, Math.round(top - reach * 0.35)); y < top; y++)
    for (let x = Math.round(cx - reach * 0.4); x < cx + reach * 0.4; x++) if (x >= 0 && x < w) hair.push(at(x, y))
  const real = hair.filter((p) => !isWall(p))
  if (real.length > hair.length * 0.3) hair = real
  else hair = skin.filter(([x, y]) => Math.abs(x - cx) < reach * 0.4 && y < top + reach * 0.2).map(([x, y]) => at(x, y))
  return {
    spot: { x: cx / w, y: cy / h, r: Math.min(0.5, (reach * 1.9) / w) },
    skin: tones.length ? nearest(SKINS, median(tones)) : undefined,
    dye: hair.length > 12 ? nearest(HAIR_COLORS.slice(0, 7), median(hair)) : undefined,
  }
}

/** Asks Claude which of the game's parts come closest. */
async function match(ask, photo) {
  const blob = await new Promise((done) => photo.toBlob(done, 'image/jpeg', 0.85))
  const list = (items) => items.map((i) => `${i.id} (${i.name})`).join(', ')
  const { text } = await ask(`This photo was chosen by a player of a dress-up game to make a cartoon avatar. Pick the closest parts from the game's art. Judge only what is visible: hair, colors and drawn features. Do not identify the person or describe anything else.
face: ${Object.entries(FACES).map(([id, about]) => `${id} (${about})`).join('; ')}
hair: ${list(STYLES)}
dye: ${list(HAIR_COLORS)}
skin, from lightest to darkest: ${list(SKINS)}. Allow for the light in the photo.
If no single face can be seen, answer {"face":null}. Answer with JSON only, using the ids: {"face":"","hair":"","dye":"","skin":""}`, { images: [blob], cache: false })
  const got = JSON.parse(/\{[^{}]*\}/.exec(text)[0])
  const known = (items, id) => (items.some((i) => i.id === id) ? id : undefined)
  return { who: known(CHARACTERS, got.face), hair: known(STYLES, got.hair), dye: known(HAIR_COLORS, got.dye), skin: known(SKINS, got.skin) }
}

/** hooks: done(person) when the player is happy with it. */
export function createMaker(dialog, hooks) {
  const view = dialog.querySelector('#maker-view')
  const row = dialog.querySelector('#maker-row')
  const heading = dialog.querySelector('h2')
  const live = dialog.querySelector('#maker-say')
  let me = null
  let photo = null
  let spot = null
  let after = null
  let turn = 0
  let told = null // Claude, once the screen has said that the photo goes there

  const button = (text, act, cls = '') => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = `btn ${cls}`
    b.textContent = text
    b.addEventListener('click', act)
    return b
  }
  function picker(text, cls) {
    const label = Object.assign(document.createElement('label'), { className: `btn pickfile ${cls}`, textContent: text })
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' })
    input.addEventListener('change', () => input.files[0] && take(input.files[0]))
    label.append(input)
    return label
  }

  async function start() {
    const mine = ++turn
    heading.textContent = 'Put me in the game'
    live.textContent = ''
    const words = document.createElement('p')
    const small = document.createElement('p')
    words.textContent = 'Choose a clear photo of your face. The game makes an avatar of you in its own drawing style, and you can try every look on.'
    small.textContent = 'Your photo is not saved.'
    told = null
    view.replaceChildren(words, small)
    row.replaceChildren(button('No photo', () => { photo = null; me = cleanPerson(START); edit() }), picker('Choose a photo', 'main'))
    const ask = await claude()
    if (mine !== turn) return
    told = ask
    small.textContent = ask ? 'Claude looks at the photo once to match your hair and colors. The game does not save it.' : 'Your photo stays on this phone and is not saved.'
  }

  async function take(file) {
    const mine = ++turn
    const ask = told
    live.textContent = ''
    let full
    try {
      full = await read(file, 1024)
    } catch {
      live.textContent = 'This picture could not be opened. Try another one.'
      return
    }
    if (mine !== turn) return
    photo = full
    const quick = guess(photo)
    spot = quick.spot
    me = cleanPerson({ ...START, ...(quick.skin && { skin: quick.skin }), ...(quick.dye && { dye: quick.dye }) })
    edit()
    if (!ask) {
      live.textContent = quick.skin ? 'Colors matched. Now pick your hair and the closest face.' : 'No face found, so pick what looks like you.'
      return
    }
    view.querySelector('.mirror').classList.add('busy')
    live.textContent = 'Matching your look…'
    try {
      const found = await match(ask, photo)
      if (mine !== turn) return
      if (!found.who) live.textContent = 'No clear face in this photo. Try another one, or pick what looks like you.'
      else {
        me = cleanPerson({ ...me, ...Object.fromEntries(Object.entries(found).filter(([, v]) => v)) })
        edit()
        live.textContent = 'Here you are. Change anything that is not right.'
      }
    } catch {
      if (mine === turn) live.textContent = 'Only the colors could be matched. Pick your hair and the closest face.'
    }
    view.querySelector('.mirror')?.classList.remove('busy')
  }

  const round = (size) => makeCanvas(size, size)
  function edit() {
    heading.textContent = 'Is this you?'
    const mirror = Object.assign(document.createElement('div'), { className: 'mirror' })
    if (photo) {
      const c = round(320)
      const r = spot.r * photo.width
      const ctx = c.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(photo, spot.x * photo.width - r, spot.y * photo.height - r, r * 2, r * 2, 0, 0, 320, 320)
      c.setAttribute('role', 'img')
      c.setAttribute('aria-label', 'Your photo')
      mirror.append(c)
    }
    const big = round(400)
    big.setAttribute('role', 'img')
    big.setAttribute('aria-label', 'Your avatar')
    mirror.append(big)
    const rows = [
      ['who', 'Face', 'faces', CHARACTERS.map((c) => ({ id: c.id, label: FACES[c.id] }))],
      ['skin', 'Skin', 'paints', SKINS],
      ['hair', 'Hair', 'faces', STYLES],
      ['dye', 'Hair color', 'paints', HAIR_COLORS],
    ].map(([key, name, cls, items]) => {
      const box = Object.assign(document.createElement('div'), { className: cls })
      box.setAttribute('role', 'group')
      box.setAttribute('aria-label', name)
      for (const item of items) {
        const b = document.createElement('button')
        b.type = 'button'
        b.dataset[key] = item.id
        b.setAttribute('aria-label', item.label ?? item.name)
        if (cls === 'paints') {
          b.className = 'paint'
          b.style.setProperty('--paint', `rgb(${item.rgb})`)
        } else {
          b.append(round(132))
          if (item.name) b.append(Object.assign(document.createElement('span'), { textContent: item.name }))
        }
        b.addEventListener('click', () => {
          me = cleanPerson({ ...me, [key]: item.id })
          paint()
        })
        box.append(b)
      }
      return { key, title: Object.assign(document.createElement('h3'), { textContent: name }), box }
    })
    function paint(first = false) {
      drawFace(big, me, 1.15)
      for (const { key, box } of rows)
        for (const b of box.children) {
          const on = b.dataset[key] === me[key]
          b.setAttribute('aria-pressed', on)
          if (b.firstChild) drawFace(b.firstChild, cleanPerson({ ...me, [key]: b.dataset[key] }))
          if (on && first) box.scrollLeft = b.offsetLeft - box.clientWidth / 2 + b.offsetWidth / 2
        }
    }
    view.replaceChildren(mirror, ...rows.flatMap((r) => [r.title, r.box]))
    view.scrollTop = 0
    row.replaceChildren(button(photo ? 'Other photo' : 'Use a photo', start), button('This is me', () => {
      const next = after
      dialog.close()
      hooks.done(me)
      next?.()
    }, 'main'))
    paint(true)
  }

  dialog.querySelector('#maker-close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    turn++
    photo = null // nothing of the photo is kept
    view.replaceChildren()
  })
  return {
    /** person: the avatar to change, or null to start with a photo. then: called when it is done. */
    open(person, then = null) {
      after = then
      dialog.showModal()
      if (person) {
        me = person
        photo = null
        live.textContent = ''
        edit()
      } else start()
      heading.focus({ preventScroll: true })
    },
    get isOpen() { return dialog.open },
  }
}
