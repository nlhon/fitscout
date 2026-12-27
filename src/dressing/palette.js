// A painter's palette. Tap a dab to use that paint. Drag a dab into the
// middle to stir it into the current color.
import { PAINTS, css, mix } from './color.js'

// Dabs sit round the plate, leaving the lower right free for the thumb hole.
const SPOTS = [
  [94, 130], [54, 116], [27, 88], [34, 55], [65, 33], [101, 23], [138, 20],
  [175, 20], [212, 23], [248, 31], [282, 46], [308, 71], [310, 104], [134, 135],
]
const BLOBS = [
  'M18 2C27 1 35 8 34 18C34 27 27 35 17 34C8 34 1 27 2 17C3 9 9 3 18 2Z',
  'M15 3C24 0 33 5 34 14C36 24 30 33 21 34C11 36 3 30 2 21C1 12 6 5 15 3Z',
  'M20 2C29 3 36 11 34 20C32 29 25 35 16 34C7 32 0 25 2 15C4 6 11 1 20 2Z',
]

export function createPalette(el, onColor) {
  const dabs = el.querySelector('#dabs')
  const puddle = el.querySelector('#puddle')
  let current = 'Grey'
  let shade = 50
  let drag = null

  dabs.innerHTML = PAINTS.map((name, i) => `<button type="button" class="dab" data-paint="${name}" style="left:${(SPOTS[i][0] / 340) * 100}%;top:${(SPOTS[i][1] / 158) * 100}%" aria-label="${name}. Press M to mix it in"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="${BLOBS[i % 3]}" fill="${css(name, name === 'Grey' ? 20 : 48)}"/><path class="shine" d="M10 13q3 -6 10 -6"/></svg></button>`).join('')

  function show() {
    puddle.style.setProperty('--paint', css(current, shade))
    for (const d of dabs.children) d.setAttribute('aria-pressed', d.dataset.paint === current)
  }
  const splash = (name) => {
    puddle.style.setProperty('--stir', css(name, 48))
    puddle.classList.remove('splash')
    void puddle.offsetWidth // restart the animation
    puddle.classList.add('splash')
  }
  function use(name) {
    current = name
    splash(name)
    show()
    onColor(current)
  }
  function stir(name) {
    current = mix(current, name)
    splash(name)
    show()
    onColor(current)
  }

  const overPuddle = (e) => {
    const b = puddle.getBoundingClientRect()
    return e.clientX > b.left - 14 && e.clientX < b.right + 14 && e.clientY > b.top - 12 && e.clientY < b.bottom + 12
  }
  dabs.addEventListener('pointerdown', (e) => {
    const dab = e.target.closest('.dab')
    if (!dab) return
    drag = { dab, x: e.clientX, y: e.clientY, moved: false }
    dab.setPointerCapture(e.pointerId)
  })
  dabs.addEventListener('pointermove', (e) => {
    if (!drag) return
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y]
    if (Math.hypot(dx, dy) > 7) drag.moved = true
    if (!drag.moved) return
    drag.dab.classList.add('held')
    drag.dab.style.translate = `${dx}px ${dy}px`
    puddle.classList.toggle('ready', overPuddle(e))
  })
  let dragged = false
  const drop = (e) => {
    if (!drag) return
    const { dab, moved } = drag
    drag = null
    dragged = moved
    dab.classList.remove('held')
    dab.style.translate = ''
    puddle.classList.remove('ready')
    if (moved && e.type === 'pointerup' && overPuddle(e)) stir(dab.dataset.paint)
  }
  dabs.addEventListener('pointerup', drop)
  dabs.addEventListener('pointercancel', drop)
  dabs.addEventListener('click', (e) => {
    const dab = e.target.closest('.dab')
    if (dab && !dragged) use(dab.dataset.paint)
    dragged = false
  })
  dabs.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm' && e.target.dataset.paint) stir(e.target.dataset.paint)
  })

  return {
    set(color, atShade) {
      current = color
      shade = atShade
      show()
    },
  }
}
