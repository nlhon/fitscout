// Play with friends: one phone goes around. Everyone dresses for the same brief on
// the same clock, then all the looks are shown together. Three rounds make a game.
// It never touches the player's own points, level, clock or winning streak.
import { drawFace } from './art.js'
import { CHALLENGES } from './challenges.js'
import { CHARACTERS, isHim, isDressed } from './catalog.js'
import { isOpen } from './designer.js'
import { dressyOf, judge, MARKS } from './judge.js'
import { picture, wonFor } from './cards.js'
import { play as hear } from './sound.js'
import { explain } from './stylist.js'
import { askFor, minutes } from './twists.js'

export const ROUNDS = [90, 75, 60] // seconds on the clock
export const FAVORITE = 10 // points for the crowd favorite
const MOST = 4
const any = (from) => from[Math.floor(Math.random() * from.length)]
const player = (i) => `Player ${i + 1}`
const list = (names) => new Intl.ListFormat('en').format(names)

/**
 * ui: the parts of the deck this shares (show, facts, div, text, button and so on).
 * hooks: dress(game, card, person), quit(), photos() the player's own photo avatars.
 */
export function createParty(ui, hooks) {
  const { show, say, div, text, strong, button, face, lens, zoom, saver, view, close } = ui
  let party = null // { people, rounds: [{ game, looks: [{ card, late }], favorite }], stage }

  const circle = (person, label) => {
    const c = Object.assign(document.createElement('canvas'), { width: 132, height: 132 })
    if (label) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', label) } else c.setAttribute('aria-hidden', true)
    if (person) drawFace(c, person)
    return c
  }
  const go = (stage) => { party.stage = stage; hooks.note(); stage() }
  const round = () => party.rounds.at(-1)
  const number = () => `Round ${party.rounds.length} of ${ROUNDS.length}`
  // Each round starts with the next player, because later ones have more time to think.
  const turnOf = (n) => (party.rounds.length - 1 + n) % party.people.length
  // Two taps, so that nobody ends the game for everyone by accident.
  const ender = (cls = 'quiet') => {
    const b = button('End game', () => {
      if (!b.dataset.sure) {
        b.dataset.sure = 1
        return void (b.textContent = 'Tap again to end')
      }
      end()
    }, cls)
    return b
  }
  function end() {
    party = null
    ui.over()
    hooks.quit()
    hooks.note()
    close()
  }

  /* ---------- who plays ---------- */

  let count = 2
  let picked = []
  let active = 0
  function setup() {
    party = null
    const people = [...hooks.photos().map((p) => ({ person: p, look: 'Your photo avatar' })), ...CHARACTERS.map((c) => ({ person: { who: c.id, hair: 'own', dye: null, skin: null }, look: c.look }))]
    const sizes = div('sides three', ...[2, 3, MOST].map((n) => {
      const b = button(n, () => { count = n; picked.length = Math.min(picked.length, n); active = free(); update() }, 'size')
      b.setAttribute('aria-label', `${n} players`)
      return b
    }))
    sizes.setAttribute('role', 'group')
    sizes.setAttribute('aria-label', 'How many players')
    const free = () => { const i = Array.from({ length: count }, (_, k) => k).find((k) => !picked[k]); return i ?? Math.min(active, count - 1) }
    const seats = div('seats')
    const ask = text('', 'who')
    const faces = div('picks', ...people.map((p) => {
      const b = button('', () => {
        picked[active] = p.person
        active = free()
        hear('tap')
        update()
        say(ask.textContent)
      }, 'face')
      b.append(circle(p.person))
      b.setAttribute('aria-label', p.look)
      b.person = p.person
      return b
    }))
    const same = (a, b) => a && ['who', 'hair', 'dye', 'skin'].every((k) => (a[k] ?? null) === (b[k] ?? null))
    const start = button('Start', () => {
      party = { people: picked.slice(0, count), rounds: [], stage: null }
      hear('begin')
      deal()
    }, 'main')
    function update() {
      for (const [i, b] of [...sizes.children].entries()) b.setAttribute('aria-pressed', i + 2 === count)
      seats.replaceChildren(...Array.from({ length: count }, (_, i) => {
        const b = button('', () => { active = i; update() }, 'seat')
        b.append(circle(picked[i]), Object.assign(document.createElement('span'), { textContent: player(i) }))
        b.setAttribute('aria-pressed', i === active)
        return b
      }))
      const ready = picked.slice(0, count).filter(Boolean).length === count
      ask.textContent = ready ? 'Everyone is ready' : `${player(active)}, pick your avatar`
      for (const b of faces.children) b.disabled = picked.some((p, i) => i !== active && same(p, b.person))
      start.disabled = !ready
    }
    active = free()
    update()
    show('Play with friends', ui.solo, text('One phone goes around. Everyone dresses for the same brief, then you see all the looks together.', 'hint'), sizes, seats, ask, faces, div('row', start))
  }

  /* ---------- a round ---------- */

  function deal() {
    // Never a House of Nova challenge: a game with friends is no place to advertise.
    const seen = party.rounds.map((r) => r.game.challenge)
    const challenge = any(CHALLENGES.filter((c) => !c.drop && !seen.includes(c)))
    const weather = any(challenge.weather)
    const sides = new Set(party.people.map((p) => isHim(p.who)))
    // Women and men in one game get a request that works for both.
    const ask = askFor(challenge, weather, sides.has(true), { open: isOpen, dressy: dressyOf, last: party.rounds.at(-1)?.game.asks[0]?.id, mixed: sides.size > 1 })
    party.rounds.push({ game: { challenge, weather, asks: ask ? [ask] : [], change: null, seconds: ROUNDS[party.rounds.length], party: true }, looks: [], favorite: null })
    go(brief)
  }
  function brief() {
    const { game } = round()
    ui.use(game)
    ui.readyScene(game.challenge.id)
    show(game.challenge.name, null, text(`${number()}. Read this together.`, 'hint'), ui.facts(),
      div('row', ender(''), button(`${player(turnOf(0))} goes first`, () => go(pass), 'main')))
  }
  function pass() {
    const { game, looks } = round()
    const i = turnOf(looks.filter(Boolean).length)
    ui.use(game)
    show(`Pass to ${player(i)}`, null, div('next', circle(party.people[i], player(i)), strong(player(i)),
      text(`${game.challenge.name}. ${looks.length ? 'The looks stay hidden until everyone is done.' : number() + '.'}`)),
    ender(), div('row', button(`Start, ${minutes(game.seconds)}`, () => {
      party.up = i
      hear('begin')
      hooks.dress(game, null, party.people[i])
      close()
    }, 'main')))
    view.classList.add('mid')
  }
  /** Someone is dressed. */
  function done(card, late, cost = 0) {
    const r = round()
    r.looks[party.up] = { card, late, cost }
    picture(card) // painted while the phone goes around
    if (late) hear('up')
    if (r.looks.filter(Boolean).length < party.people.length) go(pass)
    else if (ui.hasScene(r.game.challenge.id)) return go(arrive)
    else go(vote)
    if (late) say('Time is up.', true)
  }

  /* ---------- the reveal ---------- */

  // Everyone walks in together, where there is a picture of the place.
  function arrive() {
    const mine = party
    const { game, looks } = round()
    party.stage = vote // after a look somewhere else, it goes on from there
    ui.scenes.open(game.challenge.id, async (scene) => {
      const cards = looks.map((l) => l.card)
      scene.caption(game.challenge.name, 'Everyone is here')
      await scene.prepare(cards, cards.at(-1))
      await scene.arrive(cards, game.challenge.name, 'Everyone is here')
    }).then(() => { if (party === mine) go(vote) })
  }

  const seat = (i, card, shown, ...more) => div('side', text(player(i), 'who'), div('held', shown, lens(() => zoom(card, saver(card, 'main')), `Look closer at the look of ${player(i)}`)), ...more)
  const table = (n, ...kids) => { const t = div('table group', ...kids); t.dataset.n = n; return t }
  function vote() {
    const r = round()
    const flips = []
    const stars = r.looks.map((_, i) => {
      const b = button('Favorite', () => {
        r.favorite = r.favorite === i ? null : i
        if (r.favorite === i) hear('add')
        update()
      }, 'star')
      b.setAttribute('aria-label', `${player(i)} is the crowd favorite`)
      return b
    })
    const next = button('Show the scores', () => go(scores), 'main')
    const update = () => stars.forEach((b, i) => b.setAttribute('aria-pressed', r.favorite === i))
    update()
    show('All the looks', null, table(r.looks.length, ...r.looks.map(({ card }, i) => {
      const hidden = div('card flip', div('back'), face(card))
      flips.push(hidden)
      return seat(i, card, hidden, stars[i])
    })), text(`Count to three, and everyone points at a favorite. The crowd favorite gets ${FAVORITE} extra points.`, 'hint'), div('row', next))
    flips[0].offsetWidth // so that they are seen turning over
    flips.forEach((f, i) => { f.style.setProperty('--wait', `${i * 0.35}s`); f.classList.add('open'); hear('flip', {}, 0.1 + i * 0.35) })
    say('Here are all the looks.')
  }

  // What everyone got in a round. Nobody gets the bonus for new pieces here.
  const points = (r) => (r.marks ??= r.looks.map(({ card }) => judge(card, r.game.challenge, r.game.weather, [], r.game.asks)))
    .map((j, i) => Math.max(0, j.total - r.looks[i].cost) + (r.favorite === i ? FAVORITE : 0))
  const totals = () => party.rounds.map(points).reduce((a, b) => a.map((n, i) => n + b[i]))
  const leaders = (all) => all.map((n, i) => [n, i]).filter(([n]) => n === Math.max(...all)).map(([, i]) => i)
  const outcome = (who, rest) => (who.length > 1 ? `${list(who.map(player))} tie` : `${player(who[0])} wins${rest}`)

  // The cards are counted in the place itself, and it reacts. Then come the words.
  function scores() {
    const mine = party
    const r = round()
    if (r.crowned || !ui.hasScene(r.game.challenge.id)) return board()
    const got = points(r)
    const who = leaders(got)
    const cards = r.looks.map((l) => l.card)
    let seen = false
    ui.scenes.open(r.game.challenge.id, async (scene) => {
      seen = true
      scene.caption('The scores')
      await scene.prepare(cards, cards[who[0]])
      await scene.count(cards.map((card, i) => ({ name: player(i), card })), ui.beatsOf(r.marks, [
        { name: 'Extra time', points: r.looks.map((l, i) => -Math.min(l.cost, r.marks[i].total)) },
        { name: 'Crowd favorite', points: cards.map((_, i) => (r.favorite === i ? FAVORITE : 0)) },
      ]))
      if (scene.over) return
      if (who.length === cards.length) await scene.react(cards, [], outcome(who, ''), scene.spec.lines.tie, 0.5, 'win')
      else await scene.react(who.map((i) => cards[i]), cards.filter((_, i) => !who.includes(i)), outcome(who, ''), scene.spec.lines.group, 1, 'win')
    }).then(() => { if (party === mine) board(seen) })
  }
  function board(seen) {
    const r = round()
    const got = points(r)
    const sums = totals()
    const last = party.rounds.length === ROUNDS.length
    const who = leaders(got)
    // On the card of the winner is the place, if there is a picture of it.
    if (!r.crowned) for (const i of who) if (isDressed(r.looks[i].card.worn)) r.looks[i].card = { ...r.looks[i].card, name: wonFor(r.game.challenge) }
    r.crowned = true
    const numbers = got.map(() => strong('–'))
    const places = got.map((n, i) => i).sort((a, b) => got[b] - got[a])
    const words = div('talks', ...places.map((i) => talk(r, i, got[i], party.rounds.length > 1 ? sums[i] : null)))
    const next = button(last ? 'See who won' : 'Next round', () => (last ? go(final) : deal()), 'main')
    const heading = number()
    const tableau = table(got.length, ...r.looks.map(({ card }, i) => seat(i, card, face(card), numbers[i])))
    const foot = div('row', next)
    show(heading, null, tableau, words, foot)
    words.hidden = foot.hidden = true
    // From the last place up to the first. A tap shows everything at once.
    const order = [...places].reverse()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let began = performance.now()
    let over = false
    const finish = (quiet) => {
      if (over) return
      over = true
      numbers.forEach((el, i) => { el.textContent = got[i]; el.classList.toggle('best', who.includes(i)) })
      words.hidden = foot.hidden = false
      ui.name(outcome(who, ` ${number().toLowerCase().replace(/ of.*/, '')}`))
      if (quiet !== true) hear('win')
      say(`${outcome(who, '')}. ${places.map((i) => `${player(i)}, ${got[i]} points`).join('. ')}.`)
    }
    const EACH = 1100
    let sounded = -1
    if (seen === true) return finish(true)
    const step = () => {
      if (over || !tableau.isConnected) return
      const t = performance.now() - began
      const now = Math.floor(t / EACH)
      if (still || now >= order.length) return finish()
      order.forEach((i, k) => { if (k <= now) numbers[i].textContent = Math.round(got[i] * Math.min(1, (t - k * EACH) / (EACH * 0.7))) })
      if (now !== sounded) { sounded = now; hear('tick'); hear('tap', {}, 0.7) }
      requestAnimationFrame(step)
    }
    tableau.addEventListener('click', (e) => { if (!over) { e.stopPropagation(); finish() } }, true)
    step()
  }

  // One look in the stylist's words: a short comment, and everything else on a tap.
  function talk(r, i, got, sum) {
    const { card, late, cost } = r.looks[i]
    const j = r.marks[i]
    const box = div('talk', div('talk-head', circle(party.people[i]), div('', strong(`${player(i)}, ${got} points`),
      ...(r.favorite === i ? [text(`${FAVORITE} of them as the crowd favorite`, 'hint')] : []), ...(cost ? [text(`${cost} off for extra time`, 'hint')] : []), ...(sum === null ? [] : [text(`${sum} in total`, 'hint')]))))
    if (!isDressed(card.worn)) {
      box.append(text(`${late ? 'Time ran out before there was an outfit' : 'There is no outfit to talk about yet'}. Next round, start with one piece you love, and build everything else around it.`))
      return box
    }
    const words = explain(card, r.game.challenge, r.game.weather, j)
    const best = MARKS.reduce((a, b) => (j.marks[b.id].value > j.marks[a.id].value ? b : a)).id
    // The first sentence names the clothes, so everyone gets a comment of their own.
    const [short, ...rest] = words.works.split(/(?<=[.!?]) (?=[A-Z])/)
    const more = document.createElement('details')
    more.className = 'lesson'
    more.append(Object.assign(document.createElement('summary'), { textContent: 'Why this score' }))
    if (rest.length) more.append(text(rest.join(' ')))
    if (words.change) {
      const hint = text('', 'hinted')
      hint.append(strong('Hint:'), ` ${words.change.hint}`)
      more.append(strong('What would make it stronger'), text(words.change.why), hint)
    }
    for (const { id, name } of MARKS) {
      const { good, why } = words.marks[id]
      more.append(strong(`${name}, ${j.marks[id].value} of 25`), text(id === words.change?.mark ? 'This is the first thing to improve, as I described above.' : why || (id === best || !good ? 'I would not change anything here.' : good)))
    }
    box.append(text(short), more)
    return box
  }

  function final() {
    const sums = totals()
    const who = leaders(sums)
    const places = sums.map((n, i) => i).sort((a, b) => sums[b] - sums[a])
    // Each winner with their best look of the game.
    const best = (i) => party.rounds.reduce((a, b) => (points(b)[i] > points(a)[i] ? b : a)).looks[i].card
    show(outcome(who, ''), null,
      table(who.length, ...who.map((i) => { const card = best(i); return seat(i, card, face(card), ...(isDressed(card.worn) ? [saver(card, 'quiet')] : [])) })),
      text(who.length > 1 ? 'The best look of each winner' : 'The winner’s best look', 'hint'),
      div('talks', ...places.map((i) => div('talk', div('talk-head', circle(party.people[i]), strong(player(i)), strong(sums[i]))))),
      div('row', button('Done', end), button('Play again', () => { party.rounds = []; hear('begin'); deal() }, 'main')))
    hear('level')
    say(`${outcome(who, '')}.`)
  }

  // The steps of a game, by name, so that it can be saved.
  const STAGES = { brief, pass, vote, scores, final }

  return {
    /** The game as it is saved, and back. */
    note: () => ({ people: party.people, up: party.up, stage: Object.keys(STAGES).find((k) => STAGES[k] === party.stage) ?? 'vote', rounds: party.rounds.map(({ game, looks, favorite, crowned }) => ({ game: ui.noteOf(game), looks, favorite, crowned })) }),
    from({ people, up, stage, rounds }) {
      party = { people, up, stage: STAGES[stage], rounds: rounds.map((r) => ({ ...r, game: ui.gameOf(r.game) })) }
      ui.use(round().game)
    },
    setup, done, end, ender,
    get on() { return !!party },
    get who() { return player(party.up) },
    /** Back to where the game with friends was left. */
    resume: () => party.stage(),
  }
}
