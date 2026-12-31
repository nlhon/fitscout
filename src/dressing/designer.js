// Designer looks, and how a player earns them. Everything else in the wardrobe
// is basic and always open.
//
// Designer pieces are style only: judge.js gives them no bonus, and rivals wear
// only what the player could wear too.
import { ITEMS, OUTFITS } from './catalog.js'

const KEY = 'dressing-room-challenges-v1' // best results, wins, points and looks received

// Points from which each level starts. The first comes after about one
// challenge. First scores carry a player to about level 6, wins and better scores
// the rest of the way.
export const LEVELS = [
  { name: 'Assistant', from: 0 }, { name: 'Stylist', from: 60 }, { name: 'Senior stylist', from: 180 },
  { name: 'Editor', from: 360 }, { name: 'Creative director', from: 600 }, { name: 'Icon', from: 900 },
  { name: 'Muse', from: 1200 }, { name: 'Legend', from: 1550 },
]
const [WIN, PLAY] = [25, 10]
const LATELY = 5 // how many challenges back a piece still counts as worn lately
export const HERO = 70 // the score that earns the hero look of a House of Nova drop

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
    // How well it is going, from 0 to 5: it sets the clock, the rival and the twists.
    form: saved.form === undefined ? Math.min(3, wins) : Math.min(5, whole(saved.form)),
    streak: whole(saved.streak), // wins in a row
    plays: saved.plays === undefined ? Object.keys(best).length : whole(saved.plays),
    ask: typeof saved.ask === 'string' ? saved.ask : null, // the last special request
    lately: (Array.isArray(saved.lately) ? saved.lately : []).filter(Array.isArray).slice(-LATELY).map((ids) => ids.filter((id) => ITEMS.has(id))), // the pieces of the last challenges
  }
})()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(record)) } catch { /* not kept, then */ } }

export const level = (points = record.points) => LEVELS.findLastIndex((l) => points >= l.from) + 1

/** The one place that decides whether the player has a designer look. */
export const hasLook = (look) => (look.level && level() >= look.level) || record.granted.includes(look.twin ?? look.id)

const homes = new Map() // piece -> the looks it opens with
for (const look of OUTFITS) for (const id of look.pieces) homes.set(id, [...(homes.get(id) ?? []), look])
export const isDesigner = (id) => homes.has(id)
export const isOpen = (id) => !homes.has(id) || homes.get(id).some(hasLook)
// The look that opens this piece first.
const opener = (id) => homes.get(id).reduce((a, b) => ((b.level ?? 99) < (a.level ?? 99) ? b : a))
/** How a closed look, or the piece with this id, is opened: on a badge, and in a sentence. */
export const tagOf = (x) => { const l = x.pieces ? x : opener(x); return l.level ? `Level ${l.level}` : 'Challenge' }
export const howOf = (x) => { const l = x.pieces ? x : opener(x); return l.level ? `opens at level ${l.level}` : 'is earned in a House of Nova challenge' }
export const isHouse = (id) => !!ITEMS.get(id).house
/** The designer look someone wears, by its main piece. */
export const lookWorn = (worn) => OUTFITS.find((o) => Object.values(worn).includes(o.lead))

/** The names of looks, in a sentence. */
export const named = (looks) => new Intl.ListFormat('en').format([...new Set(looks.map((l) => l.name))])
/** What comes next: { looks, need, part of the way there }, or null at the top. */
export function next() {
  const now = level()
  const to = LEVELS[now]
  if (!to) return null
  const { from } = LEVELS[now - 1]
  return { looks: OUTFITS.filter((o) => o.level === now + 1), need: to.from - record.points, part: (record.points - from) / (to.from - from) }
}

/**
 * Adds the points of one result. again: the same challenge and rival once more.
 * A first score counts in full; after that only getting better does, so new
 * challenges and real progress pay best, and handing in the same look does not.
 * hero: the look that a good score in this challenge earns.
 * spare: seconds that were left on the clock, which pay when the player wins.
 */
export function earn({ id, total, won, tied, again, hero, spare = 0 }) {
  const known = Object.hasOwn(record.best, id)
  const before = record.best[id] ?? 0
  // The first try decides: trying again can win, but never costs anything.
  if (!again) record.plays++
  if (won) {
    record.streak++
    record.form = Math.min(5, record.form + 1)
  } else if (!again && !tied) {
    record.streak = 0
    record.form = Math.max(0, record.form - 1)
  }
  const parts = [
    [known ? 'Better than your best' : 'First time here', Math.max(0, total - before)],
    ['Playing again', known && !again && total ? PLAY : 0],
    ['Beating the rival', won ? WIN : 0],
    ['Time to spare', won ? Math.min(10, Math.floor(spare / 5)) : 0],
    [`${record.streak} wins in a row`, won && record.streak > 1 ? Math.min(25, (record.streak - 1) * 5) : 0],
  ].filter(([, n]) => n)
  const was = level()
  record.best[id] = Math.max(before, total)
  if (won) record.wins++
  record.points += parts.reduce((t, [, n]) => t + n, 0)
  const opened = !!hero && total >= HERO && !record.granted.includes(hero)
  if (opened) record.granted.push(hero)
  save()
  return { before, parts, up: level() > was, opened }
}

/** Keeps what was worn in a challenge. again: the same challenge once more, which takes the place of the last. */
export function remember(ids, again) {
  if (again) record.lately.pop()
  record.lately = [...record.lately, ids].slice(-LATELY)
  save()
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
