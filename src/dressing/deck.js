// The card collection: look at cards, trade them by code, play a quick game.
import { closeUp, decode, describe, encode, houseCard, isFull, loadCards, newName, picture, saveCards, title } from './cards.js'
import { CLUE, STATS, explain, nextThemes, suits, wants } from './rules.js'

const HAND = 3 // cards, rounds and themes in a match
const RIVAL = 8 // how hard the rival tries to dress for the theme: the best of this many looks
const upper = (s) => s[0].toUpperCase() + s.slice(1)

/** hooks: wear(card, on) put a card's look on, choices() who can wear it, count(n) cards changed. */
export function createDeck(dialog, hooks) {
  const cards = loadCards()
  const view = dialog.querySelector('#deck-view')
  const heading = dialog.querySelector('h2')
  const back = dialog.querySelector('#deck-back')
  const live = dialog.querySelector('#deck-say')
  let current = null
  let goBack = null
  let match = null

  // Spoken always; shown only when the screen does not already say it.
  const say = (text, seen = false) => {
    live.textContent = text
    live.classList.toggle('sr', !seen)
  }
  const find = (card) => cards.findIndex((c) => encode(c) === encode(card))
  function store() {
    const ok = saveCards(cards)
    hooks.count(cards.length)
    return ok
  }
  const button = (text, act, cls = '') => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = `btn ${cls}`
    b.textContent = text
    b.addEventListener('click', act)
    return b
  }
  const div = (cls, ...kids) => {
    const d = document.createElement('div')
    d.className = cls
    d.append(...kids)
    return d
  }
  const text = (words, cls = '') => Object.assign(document.createElement('p'), { textContent: words, className: cls })

  // A card face that fills in when its picture is ready.
  function face(card) {
    const d = div('card')
    d.setAttribute('role', 'img')
    d.setAttribute('aria-label', describe(card))
    picture(card).then((c) => {
      const copy = document.createElement('canvas')
      copy.width = c.width
      copy.height = c.height
      copy.getContext('2d').drawImage(c, 0, 0)
      d.replaceChildren(copy)
    }, () => d.classList.add('failed'))
    return d
  }
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/></svg>'
  // Laid over a card, so that tapping it brings it up close.
  function lens(open, name) {
    const b = button('', open, 'lens')
    b.innerHTML = ICON
    b.setAttribute('aria-label', name)
    return b
  }

  /** Saves a rival's card, or says that it is already here. */
  function saver(card, cls = '') {
    const b = button('Save this card', () => {
      if (find(card) < 0) {
        if (isFull(cards)) return void (b.textContent = 'Collection is full')
        cards.unshift({ ...card, from: 'idea' })
        if (!store()) say('This browser is not storing data, so the card will be gone when you close the page.', true)
        else say(`Card saved for ideas: ${title(card)}`)
      }
      for (const other of document.querySelectorAll('.saver')) other.refresh()
    }, `saver ${cls}`)
    b.refresh = () => {
      const had = find(card) >= 0
      b.textContent = had ? 'In your cards' : 'Save this card'
      b.disabled = had
    }
    b.refresh()
    return b
  }

  /* ---------- up close ---------- */

  // A dialog on top, so the match or card underneath stays as it was.
  function zoom(card, ...actions) {
    const box = document.createElement('dialog')
    box.className = 'zoom'
    box.setAttribute('aria-label', title(card))
    const pane = div('pane', face(card))
    const sheet = pane.firstChild
    let level = 1
    // Keeps the point at x, y (within the pane) where it is.
    const to = (next, x = pane.clientWidth / 2, y = pane.clientHeight / 2) => {
      const from = sheet.getBoundingClientRect()
      const at = pane.getBoundingClientRect()
      const [u, v] = [(at.left + x - from.left) / from.width, (at.top + y - from.top) / from.height]
      level = Math.min(4, Math.max(1, next))
      sheet.style.setProperty('--zoom', level)
      const now = sheet.getBoundingClientRect()
      pane.scrollLeft += now.left + u * now.width - at.left - x
      pane.scrollTop += now.top + v * now.height - at.top - y
      flip.textContent = level > 1 ? 'Zoom out' : 'Zoom in'
    }
    const flip = button('Zoom in', () => (level > 1 ? to(1) : to(2.4, pane.clientWidth / 2, pane.clientHeight * 0.3)))
    pane.addEventListener('click', (e) => {
      const at = pane.getBoundingClientRect()
      to(level > 1 ? 1 : 2.4, e.clientX - at.left, e.clientY - at.top)
    })
    // Two fingers.
    const spread = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    let pinch = null
    pane.addEventListener('touchstart', (e) => { pinch = e.touches.length === 2 ? { gap: spread(e.touches), level } : null }, { passive: true })
    pane.addEventListener('touchmove', (e) => {
      if (!pinch || e.touches.length !== 2) return
      e.preventDefault()
      const at = pane.getBoundingClientRect()
      const [a, b] = e.touches
      to((pinch.level * spread(e.touches)) / pinch.gap, (a.clientX + b.clientX) / 2 - at.left, (a.clientY + b.clientY) / 2 - at.top)
    }, { passive: false })
    const close = button('', () => box.close(), 'shut')
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    close.setAttribute('aria-label', 'Close')
    box.append(pane, close, div('row', flip, ...actions))
    box.addEventListener('close', () => box.remove())
    dialog.append(box)
    box.showModal()
    // The sharp picture replaces the small one when it is ready.
    picture(card).then(() => closeUp(card)).then((c) => box.open && sheet.replaceChildren(c)).catch(() => {})
  }

  function show(name, from, ...kids) {
    heading.textContent = name
    say('')
    view.classList.remove('mid')
    goBack = from
    back.hidden = !from
    view.replaceChildren(...kids)
    view.scrollTop = 0
    if (!dialog.open) dialog.showModal()
    heading.focus({ preventScroll: true })
  }

  /* ---------- all cards ---------- */

  function list() {
    match = null
    const grid = div('cards')
    for (const card of cards) {
      const b = button('', () => one(card), 'pick')
      b.append(face(card))
      if (card.from !== 'me') b.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: { trade: 'Traded', rival: 'Rival', idea: 'Idea' }[card.from] }))
      b.setAttribute('aria-label', describe(card))
      grid.append(b)
    }
    show('My AURRA Style cards', null,
      cards.length ? grid : text('No cards yet. Finish a look and tap Save as card, or add one a friend sent you.', 'empty'),
      div('row', button('Add a card', add), owed ? button('Choose your prize', () => prize(owed), 'main') : button('Play', () => play(), 'main')))
  }

  /* ---------- one card ---------- */

  function one(card, note) {
    current = card
    const mine = card.from === 'me'
    const remove = button('Remove', () => {
      if (remove.dataset.sure) {
        cards.splice(find(card), 1)
        store()
        list()
        say('Card removed')
        return
      }
      remove.dataset.sure = 1
      remove.textContent = 'Tap again to remove'
    }, 'quiet')
    const rename = button('New name', () => {
      const at = find(card)
      let name
      do name = newName()
      while (cards.some((c) => encode(c) === encode({ ...card, name })))
      cards[at] = { ...card, name }
      store()
      one(cards[at])
      say(title(cards[at]))
    }, 'quiet')
    const why = document.createElement('details')
    const scored = explain(card)
    why.innerHTML = '<summary>Why these numbers</summary><dl></dl>'
    why.lastChild.append(...STATS.flatMap((s) => {
      const dd = document.createElement('dd')
      dd.append(`${scored[s.id].why}.`, small(s.why))
      return [Object.assign(document.createElement('dt'), { textContent: `${s.name} ${scored[s.id].value}` }), dd]
    }))
    show(note ?? title(card), list,
      div('solo', face(card), lens(() => zoom(card), 'Look closer')),
      div('row', button('Share or trade', () => trade(card)), ...(card.from === 'idea' ? [] : [button('Play', () => play(card), 'main')])),
      div('row', button('Wear it', () => wear(card), 'quiet'), ...(mine ? [rename] : []), remove),
      text('Wear it lets you or your avatar try this look on, and adds its clothes to your closet.', 'hint'),
      ...(card.from === 'idea' ? [text('Saved for ideas. To play with a rival card, win a match and choose it as your prize.', 'hint')] : []),
      why)
  }

  /** Who should try it on? */
  function wear(card) {
    const go = (on) => () => { dialog.close(); hooks.wear(card, on) }
    show('Who is trying it on?', () => one(card), div('small', face(card)),
      div('stack', ...hooks.choices().map(({ on, name, about }) => {
        const b = button(name, go(on), on === 'me' ? 'main tall' : 'tall')
        b.append(Object.assign(document.createElement('small'), { textContent: about }))
        return b
      })))
  }

  /** Keeps a look as a card and shows it. */
  function keep(card) {
    const twin = cards.find((c) => encode({ ...c, name: [0, 0] }) === encode({ ...card, name: [0, 0] }))
    if (twin) return one(twin, 'Already a card')
    if (isFull(cards)) {
      list()
      return say('Your collection is full. Remove a card to save another.', true)
    }
    const kept = { ...card, from: 'me' }
    cards.unshift(kept)
    const ok = store()
    one(kept, 'AURRA Style card saved')
    say(ok ? `Card saved: ${title(kept)}` : 'This browser is not storing data, so the card will be gone when you close the page.', !ok)
  }

  /* ---------- trading ---------- */

  function trade(card) {
    const code = encode(card)
    const field = document.createElement('textarea')
    field.id = 'trade-code'
    field.readOnly = true
    field.rows = 4
    field.value = code
    field.setAttribute('aria-label', 'Trade code')
    field.addEventListener('focus', () => field.select())
    const copy = button('Copy code', async () => {
      try {
        await navigator.clipboard.writeText(code)
        copy.textContent = 'Copied'
        say('Code copied')
      } catch {
        field.focus()
        field.select()
        say('Copying is blocked here. The code is selected, so you can copy it yourself.', true)
      }
    }, 'main')
    // A real picture, so that pressing and holding it offers to save it.
    const photo = Object.assign(new Image(), { alt: describe(card) })
    const frame = div('card', photo)
    const extra = div('row')
    const words = `${title(card)}, my AURRA Style card. To add it, tap Cards, then Add a card, and paste this code: ${code}`
    picture(card).then((c) => {
      photo.src = c.toDataURL('image/png')
      c.toBlob((blob) => {
        if (!blob) return
        const file = new File([blob], 'aurra-style-card.png', { type: 'image/png' })
        if (!navigator.canShare?.({ files: [file], text: words })) return
        extra.append(button('Share picture', async () => {
          try {
            await navigator.share({ files: [file], text: words })
          } catch (e) {
            if (e.name !== 'AbortError') say('Sharing is blocked here. Press and hold the picture to save it.', true)
          }
        }))
      })
    }, () => frame.classList.add('failed'))
    show('Share or trade', () => one(card), div('small', frame),
      text('To share it, press and hold the picture. To trade, send the code to a friend: they tap Add a card and paste it. You both keep a copy.'), extra, field,
      div('row', button('Add their card', () => add(card)), copy))
  }

  function add(from) {
    const back = from?.who ? () => trade(from) : list
    const field = document.createElement('textarea')
    field.id = 'paste-code'
    field.rows = 5
    field.placeholder = 'LOOK.…'
    field.spellcheck = false
    field.autocapitalize = 'off'
    field.setAttribute('aria-label', 'Code from a friend')
    const go = () => {
      const card = decode(field.value)
      if (!card) return say(field.value.trim() ? 'That code is not complete. Ask your friend to copy all of it again.' : 'Paste a code first.', true)
      const at = find(card)
      if (at >= 0) return one(cards[at], 'You have this one')
      if (isFull(cards)) return say('Your collection is full. Remove a card to add another.', true)
      card.from = 'trade'
      cards.unshift(card)
      store()
      one(card, 'New card')
      say(`${title(card)} added`)
    }
    show('Add a card', back, text('Paste the code a friend sent you.'), field, div('row', button('Add card', go, 'main')))
    field.focus({ preventScroll: true })
  }

  /* ---------- playing: three rounds, three themes, three cards ---------- */

  const playable = () => cards.filter((c) => c.from !== 'idea')
  const same = (a, b) => encode(a) === encode(b)
  const small = (words) => Object.assign(document.createElement('small'), { textContent: words })
  const strong = (words) => Object.assign(document.createElement('b'), { textContent: words })
  const score = () => `You ${match.won}, rival ${match.lost}`
  let themes = null
  let loans = []
  let owed = null // a match that was won, until its prize is chosen

  /** The three themes, and the cards to play them with. */
  function play(card) {
    match = null
    themes ??= nextThemes()
    const own = playable()
    // Too few cards of her own: the house lends some, the same ones until they are played.
    while (own.length + loans.length < HAND) loans.push({ ...houseCard(themes[loans.length], 2), from: 'loan' })
    const all = [...own, ...loans.slice(0, Math.max(0, HAND - own.length))]
    let hand = [...new Set([...(card ? all.filter((c) => same(c, card)) : []), ...all])].slice(0, HAND)
    const start = button('Start', () => {
      match = { hand, themes, rivals: themes.map((t) => houseCard(t, RIVAL)), round: 0, won: 0, lost: 0, played: [], used: [] }
      nextThemes(true)
      themes = null
      loans = []
      owed = null
      round()
    }, 'main')
    const picks = all.map((c) => {
      const best = themes.map((t) => ({ t, ...suits(c, t) })).reduce((a, b) => (b.bonus > a.bonus ? b : a))
      const b = button('', () => {
        hand = hand.includes(c) ? hand.filter((h) => h !== c) : [...hand, c].slice(-HAND)
        refresh()
      }, 'pick choose')
      const box = div('held', face(c))
      if (c.from === 'loan') box.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: 'On loan' }))
      const note = best.bonus ? `${best.t.name} +${best.bonus}` : 'No theme'
      b.append(box, small(note))
      b.setAttribute('aria-label', `${describe(c)} ${note}`)
      return b
    })
    function refresh() {
      picks.forEach((b, i) => b.setAttribute('aria-pressed', hand.includes(all[i])))
      start.disabled = hand.length < HAND
      start.textContent = start.disabled ? `Pick ${HAND - hand.length} more` : 'Start'
    }
    refresh()
    const plan = document.createElement('ol')
    plan.className = 'themes'
    plan.append(...themes.map((t) => {
      const li = document.createElement('li')
      li.append(strong(t.name), small(upper(wants(t).join(', '))))
      return li
    }))
    show('Pick your three cards', card ? () => one(card) : list,
      text(`Three rounds, one theme each. A card scores ${CLUE} more for each thing its theme asks for.`), plan,
      div('hand', ...picks),
      text('These themes wait until you start, so you can dress for them and save a new card first.', 'hint'),
      div('row', button('Go dress', () => dialog.close()), start))
  }

  function round() {
    const { hand, themes, played, used } = match
    const theme = themes[match.round]
    let card = hand.find((c) => !played.includes(c))
    const about = text('', 'bonus')
    const picks = div('picks')
    const buttons = hand.map((c) => {
      const b = button('', () => { card = c; choose() }, 'pick choose')
      const { bonus } = suits(c, theme)
      const gone = played.includes(c)
      b.append(div('held', face(c)), small(gone ? 'Played' : `+${bonus}`))
      b.disabled = gone
      b.setAttribute('aria-label', `${describe(c)} ${gone ? 'Played' : `Theme points ${bonus}`}`)
      return b
    })
    function choose() {
      hand.forEach((c, i) => buttons[i].setAttribute('aria-pressed', c === card))
      const { met, bonus } = suits(card, theme)
      about.textContent = met.length ? `This card has ${met.join(', ')}: +${bonus}` : 'Nothing here fits the theme: +0'
      const why = explain(card)
      picks.replaceChildren(...STATS.map((s) => {
        const b = button('', () => reveal(card, s), 'stat')
        const spent = used.includes(s.id)
        b.append(strong(why[s.id].value), Object.assign(document.createElement('span'), { textContent: s.name }), small(spent ? 'Used' : why[s.id].why))
        b.disabled = spent
        return b
      }))
    }
    choose()
    const top = div('theme', strong(theme.name), small(`Wants ${wants(theme).join(', ')}`))
    const later = themes.slice(match.round + 1)
    const next = document.createElement('details')
    next.append(Object.assign(document.createElement('summary'), { textContent: `Next: ${later.map((t) => t.name).join(', then ')}` }),
      ...later.map((t) => text(`${t.name} wants ${wants(t).join(', ')}.`)))
    show(`Round ${match.round + 1} of ${HAND}`, null, top, ...(later.length ? [next] : []), div('hand', ...buttons), about, picks,
      text('Pick a card, then a number. Each card and each number works once.', 'hint'))
    say(`${score()}. Pick a card, then a number`)
  }

  function reveal(mine, s) {
    const game = match
    const theme = game.themes[game.round]
    const theirs = game.rivals[game.round]
    game.played.push(mine)
    game.used.push(s.id)
    game.round++
    const sum = (card) => {
      const [{ value, why }, { met, bonus }] = [explain(card)[s.id], suits(card, theme)]
      return { value, why, met, bonus, all: value + bonus }
    }
    const [a, b] = [sum(mine), sum(theirs)]
    if (a.all > b.all) game.won++
    if (a.all < b.all) game.lost++
    const left = HAND - game.round
    const over = !left || Math.abs(game.won - game.lost) > left
    if (over && game.won > game.lost) owed = game
    const how = a.all === b.all ? `A tie at ${a.all}.` : `${a.all} against ${b.all}. ${a.all > b.all ? 'You win this round.' : 'The rival wins this round.'}`
    const end = game.won > game.lost ? 'You win the match!' : game.won < game.lost ? 'The rival wins the match.' : 'The match is a draw.'
    const tally = (who, t) => {
      const box = div('tally', text(who), strong(t.all), small(`${s.name} ${t.value}, theme +${t.bonus}`), small(t.why), small(t.met.length ? `Has ${t.met.join(', ')}` : 'Nothing for the theme'))
      if (t.all === Math.max(a.all, b.all)) box.classList.add('best')
      return box
    }
    const hidden = div('card flip', div('back'), face(theirs))
    const next = !over ? button('Next round', round, 'main') : game.won > game.lost ? button('Choose your prize', () => prize(game), 'main') : button('Play again', () => play(), 'main')
    show(`You ${game.won}, rival ${game.lost}`, null,
      div('theme', strong(theme.name)),
      div('table',
        div('side', div('held', face(mine), lens(() => zoom(mine), 'Look closer at your card')), tally('You', a)),
        div('side', div('held', hidden, lens(() => zoom(theirs, saver(theirs, 'main')), "Look closer at the rival's card")), tally('Rival', b), saver(theirs, 'quiet'))),
      text(over ? `${how} ${end}` : how, 'result'),
      div('row', ...(over && !owed ? [button('My cards', list)] : []), next))
    view.classList.add('mid')
    say(over ? `${how} ${end}` : how)
    hidden.offsetWidth // so that it is seen turning over
    hidden.classList.add('open')
    next.focus({ preventScroll: true })
  }

  /** The winner keeps one of the rival's cards that were played, to play with. */
  function prize(game) {
    const seen = game.rivals.slice(0, game.round)
    let pick = seen[0]
    const buttons = seen.map((c) => {
      const b = button('', () => { pick = c; mark() }, 'pick choose')
      b.append(div('held', face(c)), small(title(c)))
      b.setAttribute('aria-label', describe(c))
      return b
    })
    const mark = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', seen[i] === pick))
    mark()
    const take = button('Keep this card', () => {
      const at = find(pick)
      if (at < 0 && isFull(cards)) return say('Your collection is full. Remove a card first, or choose one you saved for ideas.', true)
      if (at >= 0) cards.splice(at, 1)
      owed = null
      const won = { ...pick, from: 'rival' }
      cards.unshift(won)
      const ok = store()
      one(won, 'This card is yours')
      say(ok ? `${title(won)} is yours to play` : 'This browser is not storing data, so the card will be gone when you close the page.', !ok)
    }, 'main')
    show('You win!', list, text("Choose one of the rival's cards. It joins your cards, and you can play it in the next match."), div('hand won', ...buttons),
      div('row', button('Look closer', () => zoom(pick)), take))
    view.classList.add('mid')
  }

  back.addEventListener('click', () => goBack?.())
  dialog.querySelector('#deck-close').addEventListener('click', () => dialog.close())
  hooks.count(cards.length)
  return { list, keep, wear: hooks.wear, get open() { return dialog.open }, get current() { return current } }
}
