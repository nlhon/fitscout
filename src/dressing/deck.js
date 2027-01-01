// The card collection: look at cards, trade them by code, play a style challenge.
import { closeUp, decode, describe, encode, isFull, isPlayed, loadCards, nameFor, newName, picture, rivalCard, saveCards, title, wonFor } from './cards.js'
import { CHALLENGES, heroOf } from './challenges.js'
import { drawOutfit } from './art.js'
import { HOUSE, OUTFITS } from './catalog.js'
import { css } from './color.js'
import { earn, HERO, isOpen, level, named, LEVELS, next, record, remember } from './designer.js'
import { isDressed, isHim, ITEMS } from './catalog.js'
import { play as hear } from './sound.js'
import { does, dressyOf, MARKS, SCHEMES, judge } from './judge.js'
import { explain } from './stylist.js'
import { createParty } from './party.js'
import { createScenes, hasScene, readyScene } from './scene.js'
import { askFor, askFrom, askNote, changeFor, clockOf, minutes } from './twists.js'


/**
 * hooks: wear(card, on) put a card's look on, choices() who can wear it,
 * count(n) cards changed, who() the player's character, dress(game, card) start
 * getting dressed in the look of a card, quit() stop, closed() the cards were closed,
 * photos() the player's own photo avatars,
 * receive() put newly opened designer looks in the closet, wearLook(look) wear one.
 */
export function createDeck(dialog, hooks) {
  const cards = loadCards()
  const view = dialog.querySelector('#deck-view')
  const heading = dialog.querySelector('h2')
  const back = dialog.querySelector('#deck-back')
  const live = dialog.querySelector('#deck-say')
  let current = null
  let goBack = null
  let game = null // the challenge: { challenge, weather, asks, change, seconds, rival, mine }

  // Spoken always; shown only when the screen does not already say it.
  const say = (text, seen = false) => {
    live.textContent = text
    live.classList.toggle('sr', !seen)
  }
  const find = (card) => cards.findIndex((c) => encode(c) === encode(card))
  // The same look, whatever it is called.
  const twinOf = (card, ok = () => true) => cards.findIndex((c) => ok(c) && encode({ ...c, name: [0, 0] }) === encode({ ...card, name: [0, 0] }))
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
  function saver(card, cls = '', from = 'idea') {
    const b = button('Save this card', () => {
      if (find(card) < 0) {
        // A look kept before it was played takes the name of the challenge.
        const at = twinOf(card, (c) => !isPlayed(c) || c.name[2] === card.name[2])
        if (at < 0 && isFull(cards)) return void (b.textContent = 'Collection is full')
        if (at < 0) cards.unshift({ ...card, from })
        else cards[at] = { ...cards[at], name: card.name }
        hear('card')
        if (!store()) say('This browser is not storing data, so the card will be gone when you close the page.', true)
        else say(`Card saved: ${title(card)}`)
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

  // gone: the card that was just deleted, and where it was.
  function list(gone) {
    const grid = div('cards')
    for (const card of cards) {
      const b = button('', () => one(card), 'pick')
      b.append(face(card))
      if (card.from !== 'me') b.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: { trade: 'Traded', rival: 'Rival', idea: 'Idea' }[card.from] }))
      b.setAttribute('aria-label', describe(card))
      grid.append(b)
    }
    show('My AURRA Style cards', null,
      ...(gone ? [div('undone', text('Card deleted'), button('Undo', () => {
        cards.splice(gone.at, 0, gone.card)
        store()
        one(gone.card)
        say('Card is back')
      }, 'quiet'))] : []),
      cards.length ? grid : text('No cards yet. Finish a look and tap Save as card, or add one a friend sent you.', 'empty'),
      div('row', button('Add a card', add), button('Play', () => play(), 'main')))
  }

  /* ---------- one card ---------- */

  function one(card, note) {
    current = card
    const mine = card.from === 'me'
    // Asks first, and can be taken back afterwards.
    const remove = button('Delete card', () => {
      const keep = button('Keep it', () => one(card))
      ask.replaceChildren(text('Delete this card from your collection? The clothes stay in your closet.'), div('row', keep, button('Delete card', () => {
        const at = find(card)
        cards.splice(at, 1)
        store()
        list({ card, at })
      }, 'main')))
      ask.className = 'sure'
      ask.scrollIntoView({ block: 'nearest' })
      keep.focus({ preventScroll: true })
    }, 'quiet')
    const rename = button('New title', () => {
      const at = find(card)
      let name
      do name = newName({ ...card, name: name ?? card.name })
      while (cards.some((c) => encode(c) === encode({ ...card, name })))
      cards[at] = { ...card, name }
      store()
      one(cards[at])
      say(title(cards[at]))
    }, 'quiet')
    const ask = div('row', button('Wear it', () => wear(card), 'quiet'), ...(mine && !isPlayed(card) ? [rename] : []), remove)
    show(note ?? title(card), () => list(),
      div('solo', face(card), lens(() => zoom(card), 'Look closer')),
      div('row', button('Share or trade', () => trade(card)), button('Play', () => play(card), 'main')),
      ask,
      text('Play starts a style challenge in this look, and you can change it. Wear it lets you or your avatar try it on, and adds its clothes to your closet.', 'hint'))
  }

  /** Who should try it on? */
  function wear(card) {
    const go = (on) => () => { dialog.close(); hooks.wear(card, on) }
    show('Who is trying it on?', () => one(card), div('small', face(card)),
      div('stack', ...hooks.choices(card).map(({ on, name, about }) => {
        const b = button(name, go(on), on === 'me' ? 'main tall' : 'tall')
        b.append(Object.assign(document.createElement('small'), { textContent: about }))
        return b
      })))
  }

  /** Keeps a look as a card and shows it. */
  function keep(card) {
    const twin = cards[twinOf(card)]
    if (twin) return one(twin, 'Already a card')
    if (isFull(cards)) {
      list()
      return say('Your collection is full. Delete a card to save another.', true)
    }
    const kept = { ...card, from: 'me' }
    cards.unshift(kept)
    const ok = store()
    hear('card')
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
    const back = from?.who ? () => trade(from) : () => list()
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
      if (isFull(cards)) return say('Your collection is full. Delete a card to add another.', true)
      card.from = 'trade'
      cards.unshift(card)
      store()
      hear('card')
      one(card, 'New card')
      say(`${title(card)} added`)
    }
    show('Add a card', back, text('Paste the code a friend sent you.'), field, div('row', button('Add card', go, 'main')))
    field.focus({ preventScroll: true })
  }

  /* ---------- the style challenge: read, get dressed, meet the rival ---------- */

  const small = (words) => Object.assign(document.createElement('small'), { textContent: words })
  const strong = (words) => Object.assign(document.createElement('b'), { textContent: words })
  let bag = []
  function draw(picked) {
    if (!bag.length) {
      const novas = CHALLENGES.filter((c) => c.drop && c !== game?.challenge)
      const nova = record.plays > 4 && novas[Math.floor(Math.random() * novas.length)]
      bag = CHALLENGES.filter((c) => (c.drop ? c === nova : c !== game?.challenge))
    }
    const challenge = picked ?? bag.splice(Math.floor(Math.random() * bag.length), 1)[0]
    game = { challenge, weather: challenge.weather[Math.floor(Math.random() * challenge.weather.length)], asks: [] }
  }
  // From the third challenge there is a special request, and from the fourth, plans
  // may change halfway. They depend on who is getting dressed.
  function twist(him) {
    if (game.him === him) return
    const how = { open: isOpen, dressy: dressyOf, last: record.ask }
    const first = record.plays >= 2 ? askFor(game.challenge, game.weather, him, how) : null
    const change = record.plays >= 3 && Math.random() < 0.6 ? changeFor(game.challenge, game.weather, him, { ...how, first }) : null
    Object.assign(game, { him, asks: first ? [first] : [], change })
  }
  /** Halfway, plans change: this is what is new. The rival gets the same news. */
  function turn() {
    const { change } = game
    game.change = null
    if (change?.weather) game.weather = change.weather
    if (change?.ask) game.asks.push(change.ask)
    return change
  }

  function facts() {
    const { challenge: c, weather: w } = game
    const dl = document.createElement('dl')
    dl.className = 'facts'
    dl.append(...[['You are', c.role], ['Where', c.place], ['Weather', `${w.temp}, ${w.sky}`], ['Your goal', c.goal], ['Good to know', c.know]].flatMap(([name, words]) =>
      [Object.assign(document.createElement('dt'), { textContent: name }), Object.assign(document.createElement('dd'), { textContent: words })]))
    if (game.asks.length) dl.append(Object.assign(document.createElement('dt'), { className: 'twist', textContent: 'Special request' }), Object.assign(document.createElement('dd'), { className: 'twist', textContent: game.asks.map((a) => a.words).join(' ') }))
    return dl
  }

  /** A new challenge, or one that was not played yet. card: start in this look. id: this challenge. */
  function play(card, id) {
    if (party.on) return party.resume()
    if (id) draw(CHALLENGES.find((c) => c.id === id))
    else if (!game || game.mine) draw()
    const who = card?.who ?? hooks.who()
    twist(isHim(who))
    const { challenge } = game
    const seconds = clockOf(record.form)
    const best = Number(record.best[challenge.id]) || 0
    const go = (timed) => () => {
      game.seconds = timed ? seconds : null
      game.who = who
      hear('begin')
      readyScene(challenge.id)
      hooks.dress({ challenge, weather: game.weather, seconds: game.seconds, asks: game.asks, change: timed && !!game.change }, card)
      dialog.close()
    }
    // Alone or with friends, right at the top. Alone is already chosen.
    const alone = button('On my own', () => {})
    alone.setAttribute('aria-pressed', true)
    const friends = button('With friends', () => party.setup())
    friends.setAttribute('aria-pressed', false)
    show(challenge.name, card ? () => one(card) : () => list(),
      ...(card ? [] : [div('sides modes', alone, friends)]),
      ...(card ? [div('small', face({ ...card, name: nameFor(challenge) })), text('You start in this look, and can change all of it.', 'hint')] : []),
      facts(),
      ...(challenge.hero ? [prize(heroOf(challenge, game.him))] : []),
      text(`${record.plays < 2 ? 'Dress for it with anything from the wardrobe. Then meet your rival. Both looks get up to 25 points each for creativity, weather, event, and goal.' : record.streak > 1 ? `You have won ${record.streak} in a row, so the clock is getting shorter.` : record.form ? 'The clock gets shorter when you win and longer when you lose.' : 'Take a good look at the brief, because your rival has the same one.'}${best ? ` Your best here: ${best}.` : ''}`, 'hint'),
      button('Another challenge', () => { draw(); play(card) }, 'quiet other'),
      div('row', button('No timer', go(false)), button(`Start, ${minutes(seconds)}`, go(true), 'main')))
  }

  // What a House of Nova challenge is for.
  const prize = (hero) => {
    const { name } = OUTFITS.find((o) => o.id === hero)
    return text(record.granted.includes(hero) ? `You earned ${name} here. It is in your closet.` : `Score ${HERO} or more to earn ${name}, a ${HOUSE.name} look.`, 'prize')
  }

  // A challenge as it is saved, and back.
  const noteOf = ({ challenge, asks, change, ...rest }) => ({ ...rest, id: challenge.id, asks: asks.map(askNote), change: change && { ...change, ask: askNote(change.ask) } })
  const gameOf = ({ id, asks, change, ...rest }) => ({ ...rest, challenge: CHALLENGES.find((c) => c.id === id), asks: asks.map(askFrom), change: change && { ...change, ask: askFrom(change.ask) } })

  /** The same facts again while getting dressed. The clock waits. back: the page was closed in the middle of it. */
  function brief(back) {
    const safe = back === true ? [text('Welcome back. Your look and your time are just as you left them.', 'hint')] : []
    if (game.party) return show(game.challenge.name, null, ...safe, facts(), text('The clock is stopped while you read.', 'hint'), div('row', party.ender(''), button('Back to dressing', () => dialog.close(), 'main')))
    show(game.challenge.name, null, ...safe, facts(), text(game.seconds ? 'The clock is stopped while you read.' : 'Take your time.', 'hint'),
      div('row', button('Stop playing', () => { hooks.quit(); dialog.close() }), button('Back to dressing', () => dialog.close(), 'main')))
  }

  /** cost: points off for the extra time that was taken. */
  function result(mine, late, spare = 0, cost = 0) {
    if (party.on) return party.done(mine, late, cost)
    game.mine = mine
    const again = game.played
    // Rivals dress better the better it goes. She meets a woman, he meets a man.
    // The brief is final now, so the rival is judged by the same one.
    game.rival ??= rivalCard(game.challenge, game.weather, 2 + record.form, mine.who, game.asks)
    const { challenge, weather, rival, asks } = game
    // Trying again keeps what was new the first time.
    game.lately ??= record.lately.flat()
    const [a, b] = [judge(mine, challenge, weather, game.lately, asks), judge(rival, challenge, weather, [], asks)]
    a.total = Math.max(0, a.total - cost)
    const words = explain(mine, challenge, weather, a)
    const won = a.total > b.total
    const dressed = isDressed(mine.worn)
    if (asks[0]) record.ask = asks[0].id
    const got = earn({ id: challenge.id, total: dressed ? a.total : 0, won: won && !game.won, tied: a.total === b.total, again: game.played, hero: heroOf(challenge, isHim(mine.who)), spare: game.won ? 0 : spare })
    const { before } = got
    if (dressed) { remember(Object.values(mine.worn), game.remembered); game.remembered = true }
    game.won ||= won
    game.played = true
    const looks = got.up || got.opened ? hooks.receive() : []

    // A card that wins shows the place. In the scene it does not yet, or it would tell.
    const early = mine
    if (won && dressed) mine = game.mine = { ...mine, name: wonFor(challenge) }

    const end = won ? 'You win' : a.total < b.total ? 'The rival wins' : 'A tie'
    const hidden = div('card flip', div('back'), face(rival))
    const side = (name, card, shown, { total }, save) => div('side', text(name, 'who'),
      div('held', shown, lens(() => zoom(card, ...save('main')), `Look closer at ${name === 'You' ? 'your' : 'the rival’s'} card`)), strong(total), ...save('quiet'))
    // One line for each mark, with both scores. Tapping it tells why: what works, the
    // reason that cost most, and a hint. Only one is open at a time.
    const line = (name, words, cls = '') => { const p = text('', cls); p.append(strong(name), ` ${words}`); return p }
    const marks = div('marks', ...MARKS.map(({ id, name }, i) => {
      const { value } = a.marks[id]
      const { good, why, hint, also } = words.marks[id]
      const theirs = b.marks[id].value
      const d = document.createElement('details')
      d.name = 'mark'
      d.style.setProperty('--i', i)
      const sum = document.createElement('summary')
      sum.setAttribute('aria-label', `${name}: you ${value}, rival ${theirs}, out of 25`)
      const score = (n, best) => { const el = Object.assign(document.createElement('span'), { className: best ? 'score best' : 'score', textContent: n }); el.style.setProperty('--part', n / 25); return el }
      sum.append(score(value, value >= theirs), Object.assign(document.createElement('span'), { className: 'name', textContent: name }), score(theirs, theirs >= value))
      d.append(sum)
      if (!dressed) d.append(text('There is nothing to judge here yet.'))
      else {
        if (good) d.append(text(good))
        if (id === words.change?.mark) d.append(text('The first thing to improve here is the one I described above.'))
        else if (why) d.append(text(why), line('Hint:', hint, 'hinted'))
        else d.append(text('I would not change anything here.'))
        if (also) d.append(text(also, 'also'))
      }
      return d
    }))
    // The colors she wore, from the largest piece down.
    const colors = (card, j) => {
      const big = ['dress', 'outer', 'vest', 'top', 'bottom', 'shoes', 'bag', 'scarf', 'hat'].map((s) => card.worn[s]).filter(Boolean).slice(0, 6)
      const dots = div('dots', ...big.map((id) => {
        const i = document.createElement('i')
        i.style.background = css(card.looks[id].color, card.looks[id].shade)
        i.title = ITEMS.get(id).name
        return i
      }))
      dots.setAttribute('aria-hidden', true)
      return [dots, strong(`Color: ${SCHEMES[j.look.scheme].name.toLowerCase()}`), text(words.lesson.color)]
    }
    const { shape, rule } = words.lesson
    // What there is to learn for real life, for whoever wants to read on.
    const lesson = document.createElement('details')
    lesson.className = 'lesson'
    lesson.append(Object.assign(document.createElement('summary'), { textContent: 'Today’s style lesson' }), ...(dressed ? [...colors(mine, a), ...(shape ? [strong('Fit and proportion'), text(shape)] : []), strong('For your own closet'), text(rule)] : []))
    const next = button('Next challenge', () => play(), 'main')
    const page = (seen) => {
    show(`${end}, ${a.total} to ${b.total}`, null,
      text(`${late ? 'Time is up. ' : ''}${challenge.name}: ${challenge.goal[0].toLowerCase()}${challenge.goal.slice(1)}.`, 'hint'),
      div('table',
        side('You', mine, face(mine), a, (cls) => (dressed ? [saver(mine, cls, 'me')] : [])),
        side('Rival', rival, hidden, b, (cls) => [saver(rival, cls)])),
      ...(cost && dressed ? [text(`Your extra time took ${cost} points off.`, 'hint')] : []),
      ...(a.total > before && before ? [text(`A new best for you, up from ${before}.`, 'result')] : []),
      ...(dressed
        ? [div('stylist', heading3(a.total >= 60 ? 'Why it works' : 'What is already working'), text(words.works),
          ...(words.change ? [heading3('What would make it stronger'), text(words.change.why), line('Hint:', `${words.change.hint} There ${words.change.lost === 1 ? 'is one point' : `are ${words.change.lost} points`} to gain here.`, 'hinted')] : [text('I would not change anything about it.')]))]
        : [div('stylist', heading3('From your stylist'), text('There is no outfit to talk about yet. Start with one piece you love, and build everything else around it.'))]),
      marks,
      ...(dressed ? [lesson] : []),
      reward(got, looks, heroOf(challenge, isHim(mine.who))),
      div('row', button('Improve my look', () => {
        hooks.dress({ challenge, weather, seconds: game.seconds, asks: game.asks }, mine)
        dialog.close()
      }), next))
    for (const [i, canvas] of view.querySelectorAll('.unlock canvas').entries()) drawOutfit(canvas, looks[i])
    say(`${late ? 'Time is up. ' : ''}${end}. You have ${a.total} points and the rival ${b.total}.${looks.length ? ` Level ${level()}. New ${looks.length > 1 ? 'looks' : 'look'}: ${looks.map((l) => l.name).join(', ')}.` : ''}`)
    if (seen) {
      hidden.classList.add('still', 'open')
      if (got.up || looks.length) hear('level', {}, 0.3)
      return
    }
    hidden.offsetWidth // so that it is seen turning over
    hidden.classList.add('open')
    // The rival turns over, then the outcome, and a new level last of all.
    if (late) hear('up')
    hear('flip', {}, late ? 0.7 : 0.1)
    hear(won ? 'win' : 'near', {}, late ? 1.2 : 0.6)
    if (got.up || looks.length) hear('level', {}, late ? 2.9 : 2.3)
    }
    if (!dressed || !hasScene(challenge.id)) return page(false)
    if (late) hear('up')
    playOut(early, rival, a, b, cost, !again).then(page)
  }
  // The marks as they are told: the one that is closest comes last, so that nobody knows too early.
  function beatsOf(judged, more = []) {
    const beats = MARKS.map(({ id, name }) => ({ name, points: judged.map((j) => j.marks[id].value) }))
    const gap = ({ points }) => Math.max(...points) - Math.min(...points)
    return [...more.filter(({ points }) => points.some(Boolean)), ...beats.sort((x, y) => gap(y) - gap(x))]
  }
  const CLOSE = 6 // points apart, or less
  /** The scene of a challenge, before its result. entrance: also shows her walking in. Resolves to whether it was seen. */
  async function playOut(mine, rival, a, b, cost, entrance) {
    const { challenge } = game
    let seen = false
    await scenes.open(challenge.id, async (scene) => {
      seen = true
      const { lines } = scene.spec
      if (entrance) scene.caption(challenge.name, challenge.role)
      await scene.prepare([mine, rival], mine)
      if (entrance) await scene.arrive([mine], challenge.name, challenge.role)
      if (!scene.over) await scene.count([{ name: 'You', card: mine }, { name: 'Rival', card: rival, hidden: true }], beatsOf([a, b], [{ name: 'Extra time', points: [-Math.min(cost, a.total + cost), 0] }]))
      if (scene.over) return
      const gap = a.total - b.total
      if (gap > 0) await scene.react([mine], [rival], 'You win', lines.win, 1, 'win')
      else if (!gap) await scene.react([mine, rival], [], 'A tie', lines.tie, 0.5, 'near')
      else if (gap >= -CLOSE) await scene.react([mine, rival], [], 'So close', lines.close, 0.3, 'near')
      else await scene.react([rival], [mine], 'The rival wins', lines.lost, 0, 'near')
    })
    return seen
  }
  // The points this earned, the way to the next look, and any look that opened.
  function reward({ parts, up }, looks, hero) {
    const box = div('reward')
    const sum = parts.reduce((t, [, n]) => t + n, 0)
    const ul = document.createElement('ul')
    ul.append(...parts.map(([words, n]) => {
      const li = document.createElement('li')
      li.append(words, strong(`+${n}`))
      return li
    }))
    const to = next()
    const bar = document.createElement('i')
    bar.style.setProperty('--part', to?.part ?? 1)
    box.append(...looks.map((look) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 420, height: 690 })
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', look.name)
      return div('unlock', canvas, div('', text(look.house ? HOUSE.name : 'New designer look', 'hint'), strong(look.name), text('It is in your closet now.'), button('Wear it', () => { hooks.wearLook(look); dialog.close() })))
    }), strong(up ? `Level up: ${level()}, ${LEVELS[level() - 1].name}` : `Level ${level()}, ${LEVELS[level() - 1].name}`))
    if (hero && !record.granted.includes(hero)) box.append(prize(hero))
    if (sum) box.append(ul)
    else box.append(text('No new points this time. A higher score or a new challenge earns more.', 'hint'))
    box.append(bar, text(to ? `${to.need} ${to.need === 1 ? 'point' : 'points'} to your next ${to.looks.length > 1 ? 'looks' : 'look'}: ${named(to.looks)}.` : 'You are at the top level.', 'hint'))
    return box
  }
  const heading3 = (words) => Object.assign(document.createElement('h3'), { textContent: words })

  /* ---------- with friends ---------- */

  let mineBefore = null // the player's own challenge, while a game with friends is on
  const scenes = createScenes(dialog, { div, text, strong, button, face })
  const party = createParty({
    noteOf, gameOf, scenes, hasScene, readyScene, beatsOf, show, say, div, text, strong, button, face, lens, zoom, saver, view, facts,
    close: () => dialog.close(),
    name: (words) => { heading.textContent = words },
    use(theirs) { if (!game?.party) mineBefore = game; game = theirs },
    over() { if (game?.party) game = mineBefore; mineBefore = null },
    solo: () => play(),
  }, hooks)

  dialog.addEventListener('close', () => hooks.closed())
  back.addEventListener('click', () => goBack?.())
  dialog.querySelector('#deck-close').addEventListener('click', () => dialog.close())
  hooks.count(cards.length)
  /** What is being played, to be saved, and back. from() resolves to what to dress for. */
  const note = () => (party.on ? { party: party.note() } : { game: noteOf(game) })
  function from(saved) {
    if (saved.party) party.from(saved.party)
    else game = gameOf(saved.game)
    readyScene(game.challenge.id)
    const { challenge, weather, seconds, asks, change } = game
    return { challenge, weather, seconds, asks, change: !!change }
  }
  return { note, from, get partying() { return party.on }, resume: party.resume, list, keep, saver, play: (id) => play(undefined, id), brief, turn, does, result, wear: hooks.wear, get open() { return dialog.open }, get current() { return current } }
}
