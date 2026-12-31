// What keeps the challenges fresh once the player knows them: a clock that follows
// their skill, a special request in every brief, and plans that change halfway.
import { CLOSET, CLOSET_MEN, fits, ITEMS } from './catalog.js'
import { colorWord } from './stylist.js'

/* ---------- the clock ---------- */

// form: 0 for a beginner to 5, up with every win and down with every loss.
export const CLOCK = [180, 150, 120, 90, 75, 60]
export const clockOf = (form) => CLOCK[Math.min(CLOCK.length - 1, form)]
export const minutes = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/* ---------- requests ---------- */

// short: for the bar while dressing. words: in the brief. ok: whether a look does
// it, r is what read() in judge.js finds. good, why, hint, area: for the stylist;
// a hint never gives the answer. not: challenges and weather where it is unfair.
const seen = (r) => r.pieces.filter((p) => p.area >= 0.6 && p.slot !== 'legwear')
const has = (test) => (r) => seen(r).some((p) => test.test(colorWord(p.look)))
const color = (name, test, words) => ({
  id: name, kind: 'color', short: `Something ${name}`, words, ok: has(test), area: `the request for ${name}`,
  good: `You worked ${name} into the outfit as you were asked, and it looks like part of your plan.`,
  why: `You were asked for something ${name}, and there is none that people would notice. Listening closely to a request is a large part of what makes a good stylist.`,
  hint: 'Read the request again, and think about which piece could answer it without changing the mood of the outfit.',
})
export const ASKS = [
  color('red', /red|burgundy|coral|rust|terracotta/, 'You promised a friend you would wear something red.'),
  color('blue', /blue|navy|aqua/, 'The invitation asks every guest to wear something blue.'),
  color('green', /green|olive|teal/, 'It is for a good cause today, and everyone is wearing something green.'),
  color('yellow', /yellow|mustard|gold|amber/, 'The host loves yellow and hopes to see some on you.'),
  color('pink', /pink|berry|magenta|blush/, 'Your friends agreed that everyone wears something pink.'),
  { id: 'noblack', kind: 'color', short: 'No black', words: 'The photographer asked for no black, because it disappears in the pictures.', ok: (r) => !seen(r).some((p) => colorWord(p.look) === 'black'), area: 'the request for no black',
    good: 'You left black out as you were asked, and the outfit has more life because of it.', why: 'You were asked not to wear black, and there is still some here. Black absorbs light, so its details are easily lost in a photograph.', hint: 'Look for the darkest piece you are wearing, and ask whether it has to be that dark.' },
  { id: 'print', kind: 'print', short: 'One print', words: 'A magazine is photographing patterns today, so wear at least one print.', ok: (r) => r.pieces.some((p) => p.look.print !== 'plain' || /print|striped/.test(p.name)), not: ['talk'], area: 'the request for a print',
    good: 'You included a print as you were asked, and it gives the eye something to enjoy.', why: 'You were asked for a print, and everything here is plain. A pattern adds movement and can carry the personality of a whole outfit.', hint: 'Think about which piece has the most empty space on it.' },
  { id: 'flat', kind: 'shoes', short: 'No heels', words: 'The elevator is broken and there are four flights of stairs, so no heels.', ok: (r) => !!r.has('shoes') && !r.has('shoes').is.has('thin') && !r.has('shoes').is.has('heel'), her: true, not: ['gala', 'awards'], area: 'the stairs',
    good: 'You planned for the stairs, and you will arrive looking as fresh as when you set out.', why: 'There are four flights of stairs today, and these shoes are not made for them. Arriving tired and unsteady would undo a lot of your good work.', hint: 'Imagine reaching the third floor, and think about what your feet would say.' },
  { id: 'hat', kind: 'hat', short: 'Wear a hat', words: 'The host collects hats, and every guest wears one.', ok: (r) => !!r.has('hat'), not: ['gala', 'awards', 'talk', 'wind'], area: 'the request for a hat',
    good: 'You wore a hat for the host, and it frames your face and finishes the outfit.', why: 'Every guest was asked to wear a hat, and you are not wearing one. Joining in with a small tradition is an easy way to make a host happy.', hint: 'Read the request again, and look at your outfit from the top down.' },
  { id: 'gold', kind: 'extra', short: 'A touch of gold', words: 'You are the guest of a jeweler, so wear a touch of gold.', ok: (r) => r.pieces.some((p) => /gold/.test(p.name) || (['metal', 'enamel'].includes(p.look.fabric) && /gold|amber|yellow|mustard/.test(colorWord(p.look)))), area: 'the touch of gold',
    good: 'You remembered the touch of gold, and it warms up everything around it.', why: 'You are the guest of a jeweler, and there is no gold to be seen. A small touch near the face or hands would show that you thought of your host.', hint: 'Think about where a little light would catch the eye.' },
  { id: 'silk', kind: 'fabric', short: 'Some silk', words: 'You are meeting a silk maker, so wear a main piece in silk.', ok: (r) => r.pieces.some((p) => p.area >= 0.8 && p.look.fabric === 'silk'), area: 'the request for silk',
    good: 'You wore silk for the silk maker, and the way it moves speaks for itself.', why: 'You are meeting a silk maker, and there is no silk on any of your main pieces. Wearing what someone makes is one of the warmest compliments you can give.', hint: 'You may not need a new piece, so think about what your clothes are made of.' },
  { id: 'pack', kind: 'pack', short: 'Four pieces at most', words: 'Your suitcase is tiny today. Wear four pieces at most, and shoes count as one.', ok: (r) => r.pieces.length <= 4 && r.pieces.length > 0, not: ['interview', 'market', 'airport', 'cool', 'cold', 'rain'], area: 'the number of pieces',
    good: 'You kept to four pieces, and an outfit with nothing extra in it always looks sure of itself.', why: 'You had room for four pieces, and there are more than that here. Limits are useful to a stylist, because they make you decide what really matters.', hint: 'Take each piece away in your mind, and notice which one you would not miss.' },
  { id: 'star', kind: 'star', short: 'One showpiece', words: 'The editor wants one showpiece that turns heads, and only one.', ok: (r) => r.statements.length === 1, area: 'the showpiece',
    good: 'You gave the editor exactly one showpiece, and everything else lets it lead.', why: 'The editor asked for one showpiece, and only one. With none there is nothing to talk about, and with several they take attention from each other.', hint: 'Count the pieces that would make a stranger turn around.' },
]
/** The request to build the look around one piece. */
const around = (it) => {
  const name = it.name.toLowerCase()
  return {
    id: 'piece', kind: 'piece', only: it.id, short: `Keep the ${name}`, words: `Build your look around this piece: the ${name}. You start with it on, and it has to stay.`, ok: (r) => r.pieces.some((p) => p.id === it.id), area: 'the piece you were given',
    good: `You built the outfit around the ${name}, and it looks as though it was your idea from the start.`, why: `You were asked to build the look around the ${name}, and it is no longer here. Working with a piece you did not choose is one of the best exercises in styling.`, hint: 'Read the request again, and think about what that piece needs around it.',
  }
}
/** A request as it is saved, and back. */
export const askNote = (ask) => ask && { id: ask.id, only: ask.only }
export const askFrom = (note) => note && (note.only ? around(ITEMS.get(note.only)) : ASKS.find((a) => a.id === note.id))

const any = (from) => from[Math.floor(Math.random() * from.length)]
const fair = (ask, c, w, him) => !(ask.her && him) && !(ask.not ?? []).some((x) => x === c.id || x === w.feel || w[x])

/**
 * A request for this challenge, or null. late: one that can still be done in the
 * middle of dressing, and that goes with the first. last: the one of the last
 * game, which does not come twice in a row. mixed: women and men play together, so
 * no piece that only one of them could wear.
 */
export function askFor(c, w, him, { open, dressy, late, first, last, mixed }) {
  if (!late && !mixed && last !== 'piece' && Math.random() < 0.25) {
    // Something that suits the event, so that building around it is possible. Never
    // a House of Nova piece: a request must not feel like an advertisement.
    const [lo, hi] = c.dress
    const from = (him ? CLOSET_MEN : CLOSET).flatMap((t) => t.groups.flatMap((g) => g.items)).filter((it) => ['top', 'bottom', 'shoes', 'bag'].includes(it.slot) && !it.house && open(it.id) && fits(it.id, him) && dressy(it.id, c, w) >= lo && dressy(it.id, c, w) <= hi)
    if (from.length) return around(any(from))
  }
  const easy = ['color', 'hat', 'extra', 'fabric', 'shoes', 'print']
  const asks = ASKS.filter((a) => a.id !== last && fair(a, c, w, him) && (!late || (easy.includes(a.kind) && a.kind !== first?.kind && !(first?.kind === 'pack' && ['hat', 'extra'].includes(a.kind)) && !(first?.only && ['shoes', 'color'].includes(a.kind)))))
  return asks.length ? any(asks) : null
}

/** What changes halfway: { weather } or { ask }, with the words for it, or null. */
export function changeFor(c, w, him, how) {
  const other = c.weather.find((o) => o.feel !== w.feel)
  if (other && Math.random() < 0.5 && !how.first?.not?.some((x) => x === other.feel || other[x])) return { weather: other, title: 'The weather has changed', words: `It is now ${other.temp.split(' / ')[0]}, ${other.sky}.` }
  const ask = askFor(c, w, him, { ...how, late: true })
  return ask && { ask, title: 'A new request', words: ask.words }
}
export const EXTRA = 15 // seconds added when plans change
