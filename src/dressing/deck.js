// The card collection: look at cards, trade them by code, play a style challenge.
import { closeUp, decode, describe, encode, isFull, loadCards, newName, picture, rivalCard, saveCards, title } from './cards.js'
import { CHALLENGES } from './challenges.js'
import { drawOutfit } from './art.js'
import { HOUSE, OUTFITS } from './catalog.js'
import { css } from './color.js'
import { earn, HERO, level, named, LEVELS, next, record } from './designer.js'
import { ITEMS } from './catalog.js'
import { MARKS, SCHEMES, advise, judge, proportion } from './judge.js'

const MINUTES = 3 // to get dressed for a challenge

/**
 * hooks: wear(card, on) put a card's look on, choices() who can wear it,
 * count(n) cards changed, who() the player's character, dress(game, card) start
 * getting dressed in the look of a card, quit() stop, closed() the cards were closed,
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
  let game = null // the challenge: { challenge, weather, rival, timed, mine }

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
  function saver(card, cls = '', from = 'idea') {
    const b = button('Save this card', () => {
      if (find(card) < 0) {
        if (isFull(cards)) return void (b.textContent = 'Collection is full')
        cards.unshift({ ...card, from })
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

  function list() {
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
      div('row', button('Add a card', add), button('Play', () => play(), 'main')))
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
    show(note ?? title(card), list,
      div('solo', face(card), lens(() => zoom(card), 'Look closer')),
      div('row', button('Share or trade', () => trade(card)), button('Play', () => play(card), 'main')),
      div('row', button('Wear it', () => wear(card), 'quiet'), ...(mine ? [rename] : []), remove),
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

  /* ---------- the style challenge: read, get dressed, meet the rival ---------- */

  const small = (words) => Object.assign(document.createElement('small'), { textContent: words })
  const strong = (words) => Object.assign(document.createElement('b'), { textContent: words })
  let bag = []
  function draw(picked) {
    if (!bag.length) bag = CHALLENGES.filter((c) => c !== game?.challenge)
    const challenge = picked ?? bag.splice(Math.floor(Math.random() * bag.length), 1)[0]
    game = { challenge, weather: challenge.weather[Math.floor(Math.random() * challenge.weather.length)] }
  }

  function facts() {
    const { challenge: c, weather: w } = game
    const dl = document.createElement('dl')
    dl.className = 'facts'
    dl.append(...[['You are', c.role], ['Where', c.place], ['Weather', `${w.temp}, ${w.sky}`], ['Your goal', c.goal], ['Good to know', c.know]].flatMap(([name, words]) =>
      [Object.assign(document.createElement('dt'), { textContent: name }), Object.assign(document.createElement('dd'), { textContent: words })]))
    return dl
  }

  /** A new challenge, or one that was not played yet. card: start in this look. id: this challenge. */
  function play(card, id) {
    if (id) draw(CHALLENGES.find((c) => c.id === id))
    else if (!game || game.mine) draw()
    const { challenge } = game
    const best = Number(record.best[challenge.id]) || 0
    const go = (timed) => () => {
      // Rivals dress better the more often they lose.
      game.rival ??= rivalCard(challenge, game.weather, 2 + Math.min(4, record.wins), hooks.who())
      game.timed = timed
      hooks.dress({ challenge, weather: game.weather, seconds: timed ? MINUTES * 60 : null }, card)
      dialog.close()
    }
    show(challenge.name, card ? () => one(card) : list,
      ...(card ? [div('small', face(card)), text('You start in this look, and can change all of it.', 'hint')] : []),
      facts(),
      ...(challenge.hero ? [prize(challenge.hero)] : []),
      text(`Dress for it with anything from the wardrobe. Then meet your rival. Both looks get up to 25 points each for creativity, weather, event, and goal.${best ? ` Your best here: ${best}.` : ''}`, 'hint'),
      button('Another challenge', () => { draw(); play(card) }, 'quiet other'),
      div('row', button('No timer', go(false)), button(`Start, ${MINUTES} minutes`, go(true), 'main')))
  }

  // What a House of Nova challenge is for.
  const prize = (hero) => {
    const { name } = OUTFITS.find((o) => o.id === hero)
    return text(record.granted.includes(hero) ? `You earned ${name} here. It is in your closet.` : `Score ${HERO} or more to earn ${name}, a ${HOUSE.name} look.`, 'prize')
  }

  /** The same facts again while getting dressed. The clock waits. */
  function brief() {
    show(game.challenge.name, null, facts(), text(game.timed ? 'The clock is stopped while you read.' : 'Take your time.', 'hint'),
      div('row', button('Stop playing', () => { hooks.quit(); dialog.close() }), button('Back to dressing', () => dialog.close(), 'main')))
  }

  function result(mine, late) {
    game.mine = mine
    const { challenge, weather, rival } = game
    const [a, b] = [judge(mine, challenge, weather), judge(rival, challenge, weather)]
    const won = a.total > b.total
    const dressed = Object.keys(mine.worn).length > 0
    const got = earn({ id: challenge.id, total: dressed ? a.total : 0, won: won && !game.won, again: game.played, hero: challenge.hero })
    const { before } = got
    game.won ||= won
    game.played = true
    const looks = got.up || got.opened ? hooks.receive() : []

    const end = won ? 'You win' : a.total < b.total ? 'The rival wins' : 'A tie'
    const hidden = div('card flip', div('back'), face(rival))
    const side = (name, card, shown, { total }, save) => div('side', text(name, 'who'),
      div('held', shown, lens(() => zoom(card, ...save('main')), `Look closer at ${name === 'You' ? 'your' : 'the rival’s'} card`)), strong(total), ...save('quiet'))
    const table = document.createElement('table')
    table.className = 'marks'
    table.innerHTML = '<caption class="sr">Points out of 25</caption><thead class="sr"><tr><th>You</th><th>Mark</th><th>Rival</th></tr></thead><tbody></tbody>'
    table.lastChild.append(...MARKS.map(({ id, name }, i) => {
      const [x, y] = [a.marks[id].value, b.marks[id].value]
      const row = document.createElement('tr')
      row.style.setProperty('--i', i)
      row.append(...[[x, x >= y], [name, false], [y, y >= x]].map(([words, best], k) => {
        const cell = document.createElement(k === 1 ? 'th' : 'td')
        cell.textContent = words
        if (k !== 1) cell.style.setProperty('--part', words / 25)
        if (best) cell.className = 'best'
        return cell
      }))
      return row
    }))

    // One mark, explained: what works, where the points went, what to change, and
    // a rule to take home. The rival's says only the first two.
    const line = (name, words, cls = '') => { const p = text('', cls); p.append(strong(name), ` ${words}`); return p }
    const lesson = (j, { id, name }, tips, open) => {
      const { value, good, issues, rule } = j.marks[id]
      const d = document.createElement('details')
      d.className = 'note'
      d.open = open
      const sum = document.createElement('summary')
      sum.append(strong(name), Object.assign(document.createElement('span'), { textContent: `${value} of 25` }))
      d.append(sum)
      if (good) d.append(line('What works.', good))
      if (issues.length) {
        const ul = document.createElement('ul')
        ul.append(...issues.map(({ lost, label }) => {
          const li = document.createElement('li')
          li.append(label, strong(`−${lost}`))
          return li
        }))
        d.append(text('Where the points went', 'sub'), ul)
      } else d.append(line('Full marks.', 'I would not change a thing.'))
      if (!tips) return d
      if (issues.length) {
        const tip = tips[id]
        d.append(line('Why it matters.', issues[0].why), line('Try this.', tip ? tip.words : issues[0].fix, 'try-this'))
        if (tip) d.lastChild.append(Object.assign(document.createElement('span'), { className: 'gain', textContent: `+${tip.gain} on your total` }))
      }
      d.append(line('For your own closet.', rule, 'keep'))
      return d
    }
    const notes = (j, tips) => {
      const low = MARKS.reduce((m, n) => (j.marks[n.id].value < j.marks[m.id].value ? n : m))
      return div('notes', ...MARKS.map((m) => lesson(j, m, tips, !!tips && m === low)))
    }
    // The colors she wore, from the largest piece down.
    const colors = (card, j) => {
      const big = ['dress', 'outer', 'top', 'bottom', 'shoes', 'bag', 'scarf', 'hat'].map((s) => card.worn[s]).filter(Boolean).slice(0, 6)
      const dots = div('dots', ...big.map((id) => {
        const i = document.createElement('i')
        i.style.background = css(card.looks[id].color, card.looks[id].shade)
        i.title = ITEMS.get(id).name
        return i
      }))
      dots.setAttribute('aria-hidden', true)
      const { name, why, use } = SCHEMES[j.scheme]
      return div('lesson', dots, strong(`Color: ${name.toLowerCase()}`), text(why), line('For your own closet.', use))
    }
    const shape = (card) => {
      const p = proportion(card)
      return p ? [div('lesson', strong('Fit and proportion'), text(p.see), line('For your own closet.', p.use))] : []
    }
    const tips = advise(mine, challenge, weather)
    const best = MARKS.reduce((m, n) => (a.marks[n.id].value > a.marks[m.id].value ? n : m))
    const first = MARKS.map(({ id }) => tips[id]).filter(Boolean).sort((x, y) => y.gain - x.gain)[0]
    const opening = `${a.total >= 80 ? 'This is a look with a point of view.' : a.total >= 60 ? 'You have a strong base here.' : 'Every stylist starts with a first draft, and this is yours.'} ${{ creativity: 'Your best work is in the creative choices.', weather: 'You read the weather best.', event: 'You read the room best.', goal: 'You are clearest about what you want to say.' }[best.id]}${first ? ` If you change only one thing: ${first.words[0].toLowerCase()}${first.words.slice(1)} I tried it, and it takes you from ${a.total} to ${a.total + first.gain}.` : ''}`
    const theirs = document.createElement('details')
    theirs.append(Object.assign(document.createElement('summary'), { textContent: 'How the rival was scored' }), notes(b))
    const next = button('Next challenge', () => play(), 'main')
    show(`${end}, ${a.total} to ${b.total}`, null,
      text(`${late ? 'Time is up. ' : ''}${challenge.name}: ${challenge.goal[0].toLowerCase()}${challenge.goal.slice(1)}.`, 'hint'),
      div('table',
        side('You', mine, face(mine), a, (cls) => (dressed ? [saver(mine, cls, 'me')] : [])),
        side('Rival', rival, hidden, b, (cls) => [saver(rival, cls)])),
      table,
      ...(a.total > before && before ? [text(`A new best for you, up from ${before}.`, 'result')] : []),
      reward(got, looks, challenge.hero),
      heading3('From your stylist'),
      ...(dressed
        ? [text(opening, 'said'), text('Each mark starts at 25. Tap one to see where its points went and how to win them back.', 'hint'), notes(a, tips), colors(mine, a), ...shape(mine)]
        : [text('There is nothing to judge yet. Start with one piece you love, and build the rest around it.', 'said')]),
      theirs,
      text('These are guidelines, not laws. Once you know why a rule works, you can break it on purpose.', 'hint'),
      div('row', button('Improve my look', () => {
        hooks.dress({ challenge, weather, seconds: game.timed ? MINUTES * 60 : null }, mine)
        dialog.close()
      }), next))
    for (const [i, canvas] of view.querySelectorAll('.unlock canvas').entries()) drawOutfit(canvas, looks[i])
    say(`${late ? 'Time is up. ' : ''}${end}. You have ${a.total} points and the rival ${b.total}.${looks.length ? ` Level ${level()}. New ${looks.length > 1 ? 'looks' : 'look'}: ${looks.map((l) => l.name).join(', ')}.` : ''}`)
    hidden.offsetWidth // so that it is seen turning over
    hidden.classList.add('open')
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
    box.append(bar, text(to ? `${to.need} points to your next ${to.looks.length > 1 ? 'looks' : 'look'}: ${named(to.looks)}.` : 'You are at the top level.', 'hint'))
    return box
  }
  const heading3 = (words) => Object.assign(document.createElement('h3'), { textContent: words })

  dialog.addEventListener('close', () => hooks.closed())
  back.addEventListener('click', () => goBack?.())
  dialog.querySelector('#deck-close').addEventListener('click', () => dialog.close())
  hooks.count(cards.length)
  return { list, keep, play: (id) => play(undefined, id), brief, result, wear: hooks.wear, get open() { return dialog.open }, get current() { return current } }
}
