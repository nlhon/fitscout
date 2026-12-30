// A painter's palette. Tap a dab to use that paint. While mixing, every dab that
// is tapped goes into the middle, and twice makes it stronger. A dab can also be
// dragged into the middle to stir it into the current color.
import { PAINTS, blend, colorName, css, pot, potOf } from './color.js'

// Dabs sit round the plate, in the order of PAINTS.
const SPOTS = [
  [176, 136], [135, 137], [94, 130], [54, 116], [27, 88], [34, 55], [65, 33], [101, 23], [138, 20],
  [175, 20], [212, 23], [248, 31], [282, 46], [308, 71], [310, 104], [276, 122],
]
const BLOBS = [
  'M18 2C27 1 35 8 34 18C34 27 27 35 17 34C8 34 1 27 2 17C3 9 9 3 18 2Z',
  'M15 3C24 0 33 5 34 14C36 24 30 33 21 34C11 36 3 30 2 21C1 12 6 5 15 3Z',
  'M20 2C29 3 36 11 34 20C32 29 25 35 16 34C7 32 0 25 2 15C4 6 11 1 20 2Z',
]

export function createPalette(el, onColor, onMix = () => {}) {
  const dabs = el.querySelector('#dabs')
  const puddle = el.querySelector('#puddle')
  let current = 'Grey'
  let shade = 50
  let drag = null
  let mixing = false
  let parts = [] // the dabs in the mix, in the order they were tapped
  const color = (name) => { const [c, s] = pot(name); return css(c, s ?? (name === 'Grey' ? 38 : 48)) }

  dabs.innerHTML = PAINTS.map((name, i) => `<button type="button" class="dab" data-paint="${name}" style="left:${(SPOTS[i][0] / 340) * 100}%;top:${(SPOTS[i][1] / 158) * 100}%" aria-label="${name}. Press M to mix it in"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="${BLOBS[i % 3]}" fill="${color(name)}"/><path class="shine" d="M10 13q3 -6 10 -6"/></svg></button>`).join('')

  function show() {
    puddle.style.setProperty('--paint', css(current, shade))
    for (const d of dabs.children) d.setAttribute('aria-pressed', mixing ? parts.includes(d.dataset.paint) : d.dataset.paint === potOf(current, shade))
  }
  const splash = (name) => {
    puddle.style.setProperty('--stir', color(name))
    puddle.classList.remove('splash')
    void puddle.offsetWidth // restart the animation
    puddle.classList.add('splash')
  }
  function take(paint, name) {
    // After black or white, a color starts in the middle of its shades again.
    const ends = ['Black', 'White'].includes(potOf(current, shade))
    current = paint.color
    shade = paint.shade ?? (ends ? 50 : shade)
    splash(name)
    show()
    onColor({ color: current, shade })
  }
  const use = (name) => { const [c, s] = pot(name); take({ color: c, shade: s }, name) }
  const stir = (name) => take(blend([[current, shade], pot(name)], [0.6, 0.4]), name)
  const words = () => [...new Set(parts)].map((p) => { const n = parts.filter((q) => q === p).length; return n > 1 ? `${n} ${colorName(p)}` : colorName(p) }).join(' + ')
  function add(name) {
    parts.push(name)
    const kinds = [...new Set(parts)]
    kinds.length > 1 ? take(blend(kinds.map(pot), kinds.map((k) => parts.filter((p) => p === k).length)), name) : use(name)
    onMix(words())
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
    if (moved && e.type === 'pointerup' && overPuddle(e)) (mixing ? add : stir)(dab.dataset.paint)
  }
  dabs.addEventListener('pointerup', drop)
  dabs.addEventListener('pointercancel', drop)
  dabs.addEventListener('click', (e) => {
    const dab = e.target.closest('.dab')
    if (dab && !dragged) (mixing ? add : use)(dab.dataset.paint)
    dragged = false
  })
  dabs.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm' && e.target.dataset.paint) (mixing ? add : stir)(e.target.dataset.paint)
  })

  return {
    set(now, atShade, mix = false) {
      current = now
      shade = atShade
      if (mix !== mixing) onMix(words())
      mixing = mix
      show()
    },
    /** Empties the mix. The color itself stays until something is tapped. */
    clear() {
      parts = []
      show()
      onMix('')
    },
  }
}
