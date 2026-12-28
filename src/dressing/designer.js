// Designer looks, and how a player earns them. Everything else in the wardrobe
// is basic and always open.
//
// Designer pieces are style only: judge.js gives them no bonus, and rivals wear
// only what the player could wear too.
import { OUTFITS } from './catalog.js'

const KEY = 'dressing-room-challenges-v1' // best results, wins, points and looks received

// Points from which each level starts. The first comes after about one
// challenge, the last after about eleven.
export const LEVELS = [
  { name: 'Assistant', from: 0 }, { name: 'Stylist', from: 60 }, { name: 'Senior stylist', from: 180 },
  { name: 'Editor', from: 360 }, { name: 'Creative director', from: 600 }, { name: 'Icon', from: 900 },
]
const [WIN, PLAY] = [25, 10]

const whole = (n) => Math.max(0, Math.floor(n)) || 0
const known = (ids) => (Array.isArray(ids) ? OUTFITS.map((o) => o.id).filter((id) => ids.includes(id)) : [])
export const record = (() => {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { /* private mode, damaged data, or no browser */ }
  const best = Object.fromEntries(Object.entries(saved.best ?? {}).map(([id, n]) => [id, Math.min(100, whole(n))]))
  const wins = whole(saved.wins)
  return {
    best, wins,
    // Challenges played before there were levels count too.
    points: saved.points === undefined ? Object.values(best).reduce((a, b) => a + b, wins * WIN) : whole(saved.points),
    given: known(saved.given), // looks that were put in the closet
    granted: known(saved.granted), // looks opened in another way than by level
  }
})()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(record)) } catch { /* not kept, then */ } }

export const level = (points = record.points) => LEVELS.findLastIndex((l) => points >= l.from) + 1

/** The one place that decides whether the player has a designer look. */
export const hasLook = (look) => level() >= look.level || record.granted.includes(look.id)

const homes = new Map() // piece -> the looks it opens with
for (const look of OUTFITS) for (const id of look.pieces) homes.set(id, [...(homes.get(id) ?? []), look])
export const isDesigner = (id) => homes.has(id)
export const isOpen = (id) => !homes.has(id) || homes.get(id).some(hasLook)
/** The level that opens this piece. */
export const levelOf = (id) => Math.min(...(homes.get(id) ?? [{ level: 1 }]).map((l) => l.level))
/** The designer look someone wears, by its main piece. */
export const lookWorn = (worn) => OUTFITS.find((o) => Object.values(worn).includes(o.lead))

/** What comes next: { look, need, part of the way there }, or null at the top. */
export function next() {
  const now = level()
  const to = LEVELS[now]
  if (!to) return null
  const { from } = LEVELS[now - 1]
  return { look: OUTFITS.find((o) => o.level === now + 1), need: to.from - record.points, part: (record.points - from) / (to.from - from) }
}

/**
 * Adds the points of one result. again: the same challenge and rival once more.
 * A first score counts in full; after that only getting better does, so new
 * challenges and real progress pay best, and handing in the same look does not.
 */
export function earn({ id, total, won, again }) {
  const known = Object.hasOwn(record.best, id)
  const before = record.best[id] ?? 0
  const parts = [
    [known ? 'Better than your best' : 'First time here', Math.max(0, total - before)],
    ['Playing again', known && !again && total ? PLAY : 0],
    ['Beating the rival', won ? WIN : 0],
  ].filter(([, n]) => n)
  const was = level()
  record.best[id] = Math.max(before, total)
  if (won) record.wins++
  record.points += parts.reduce((t, [, n]) => t + n, 0)
  save()
  return { before, parts, up: level() > was }
}

/** Looks that are open but were not put in the closet yet. Each comes once. */
export function deliver() {
  const looks = OUTFITS.filter((o) => hasLook(o) && !record.given.includes(o.id))
  if (looks.length) {
    record.given.push(...looks.map((o) => o.id))
    save()
  }
  return looks
}
