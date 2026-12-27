// A row of choices laid along an arc, with the chosen one at the top.
// Drag to spin, tap a choice to bring it to the middle, or use arrow keys.
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/**
 * el     positioned box; its top centre is the top of the arc
 * wrap   true makes an endless wheel
 * onPick called with the index, live while dragging
 */
export function createArc(el, { wrap, onPick }) {
  let items = []
  let at = [] // each item's place on the arc, in degrees
  let R = 1
  let tilt = false
  let pos = 0
  let index = 0
  let drag = null
  let frame = 0

  const span = () => at[at.length - 1] + (at[1] ?? 0) // one full turn when wrapping
  // Shortest signed distance from the middle, going round if we can.
  const gap = (i) => {
    const d = at[i] - pos
    return wrap ? d - Math.round(d / span()) * span() : d
  }
  const nearest = () => at.reduce((best, _, i) => (Math.abs(gap(i)) < Math.abs(gap(best)) ? i : best), 0)

  function place() {
    items.forEach((node, i) => {
      const d = gap(i)
      const a = (d * Math.PI) / 180
      node.style.visibility = Math.abs(d) > 70 ? 'hidden' : ''
      node.style.transform = `translate(-50%, -50%) translate(${R * Math.sin(a)}px, ${R * (1 - Math.cos(a))}px)${tilt ? ` rotate(${d}deg)` : ''}`
      node.classList.toggle('on', i === index)
    })
    el.setAttribute('aria-valuenow', index)
    el.setAttribute('aria-valuetext', items[index]?.dataset.name ?? '')
  }
  function glide(to) {
    cancelAnimationFrame(frame)
    const from = pos
    const start = performance.now()
    const step = (now) => {
      const t = calm.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 260))
      pos = from + (to - from) * (1 - (1 - t) ** 3)
      place()
      if (t < 1) frame = requestAnimationFrame(step)
    }
    step(start)
  }
  function choose(i, tell = true) {
    const moved = i !== index
    index = i
    glide(pos + gap(i))
    if (moved && tell) onPick(i)
  }

  const bearing = (e) => {
    const box = el.getBoundingClientRect()
    return (Math.atan2(e.clientX - box.left - box.width / 2, box.top + el.arcTop + R - e.clientY) * 180) / Math.PI
  }
  el.arcTop = 0
  el.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(frame)
    drag = { from: bearing(e), pos, x: e.clientX, y: e.clientY, moved: false, on: items.indexOf(e.target.closest('[data-name]')) }
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', (e) => {
    if (!drag) return
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true
    if (!drag.moved) return
    pos = drag.pos - (bearing(e) - drag.from)
    if (!wrap) pos = Math.min(at[at.length - 1], Math.max(0, pos))
    const i = nearest()
    if (i !== index) {
      index = i
      onPick(i)
    }
    place()
  })
  const end = (e) => {
    if (!drag) return
    const { moved, on } = drag
    drag = null
    choose(!moved && e.type === 'pointerup' && on >= 0 ? on : nearest())
  }
  el.addEventListener('pointerup', end)
  el.addEventListener('pointercancel', end)
  el.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const i = index + by
    if (wrap) choose((i + items.length) % items.length)
    else if (items[i]) choose(i)
  })

  return {
    /** step: degrees between items, or a pixel gap when items vary in width. */
    layout({ radius, top, step, space, tilted = false }) {
      R = radius
      tilt = tilted
      el.arcTop = top
      el.style.setProperty('--top', `${top}px`)
      items = [...el.children]
      let edge = 0
      at = items.map((node, i) => {
        if (step) return i * step
        const w = node.offsetWidth
        const mid = i ? edge + space + w / 2 : 0
        edge = mid + w / 2
        return ((mid / R) * 180) / Math.PI
      })
      el.setAttribute('aria-valuemin', 0)
      el.setAttribute('aria-valuemax', items.length - 1)
      cancelAnimationFrame(frame)
      pos = at[index] ?? 0
      place()
    },
    set(i) {
      index = i
      cancelAnimationFrame(frame)
      pos = at[i] ?? 0
      place()
    },
  }
}
