// The card collection: look at cards, trade them by code, play a quick game.
import { STATS, closeUp, decode, describe, encode, houseCard, isFull, loadCards, newName, picture, points, saveCards, title } from './cards.js'

const ROUNDS = 3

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
        cards.unshift({ ...card, from: 'rival' })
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
    match = null
    const grid = div('cards')
    for (const card of cards) {
      const b = button('', () => one(card), 'pick')
      b.append(face(card))
      if (card.from !== 'me') b.append(Object.assign(document.createElement('span'), { className: 'tag', textContent: card.from === 'trade' ? 'Traded' : 'Rival' }))
      b.setAttribute('aria-label', describe(card))
      grid.append(b)
    }
    show('My AURRA Style cards', null,
      cards.length ? grid : text('No cards yet. Finish a look and tap Save as card, or add one a friend sent you.', 'empty'),
      div('row', button('Add a card', add), ...(cards.length ? [button('Play', () => play(), 'main')] : [])))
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
    why.innerHTML = `<summary>How points work</summary><dl>${STATS.map((s) => `<dt>${s.name}</dt><dd>${s.why}</dd>`).join('')}</dl>`
    show(note ?? title(card), list,
      div('solo', face(card), lens(() => zoom(card), 'Look closer')),
      div('row', button('Share or trade', () => trade(card)), button('Play', () => play(card), 'main')),
      div('row', button('Wear it', () => wear(card), 'quiet'), ...(mine ? [rename] : []), remove),
      text('Wear it lets you or your avatar try this look on, and adds its clothes to your closet.', 'hint'),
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

  /* ---------- playing: best of three, highest number wins ---------- */

  function play(card = cards[0]) {
    match = { mine: card, won: 0, lost: 0, used: [] }
    round()
  }
  function rival() {
    const others = cards.filter((c) => encode(c) !== encode(match.mine) && !match.used.includes(encode(c)))
    const next = others.length && Math.random() < 0.6 ? others[Math.floor(Math.random() * others.length)] : houseCard()
    match.used.push(encode(next))
    return next
  }
  const score = () => `You ${match.won}, rival ${match.lost}`

  function round() {
    const game = match
    const { mine } = match
    const theirs = rival()
    const [a, b] = [points(mine), points(theirs)]
    const hidden = div('card flip', div('back'), face(theirs))
    hidden.querySelector('[role=img]').setAttribute('aria-hidden', 'true')
    const result = text('Pick your strongest number. Highest wins.', 'result')
    const picks = div('picks', ...STATS.map((s) => {
      const btn = button('', () => reveal(s, btn), 'stat')
      btn.innerHTML = `<b>${a[s.id]}</b><span>${s.name}</span>`
      return btn
    }))
    const next = div('row')
    const closer = lens(() => zoom(theirs, saver(theirs, 'main')), "Look closer at the rival's card")
    const save = saver(theirs, 'quiet')
    closer.hidden = true
    save.classList.add('later')
    save.inert = true
    show(score(), () => one(mine),
      div('table',
        div('side', div('held', face(mine), lens(() => zoom(mine), 'Look closer at your card')), text('You')),
        div('side', div('held', hidden, closer), text('Rival'), save)),
      result, picks, next)
    view.classList.add('mid')
    say('Pick your strongest number')

    function reveal(s, btn) {
      const [x, y] = [a[s.id], b[s.id]]
      hidden.classList.add('open')
      closer.hidden = false
      save.inert = false
      save.classList.remove('later')
      hidden.querySelector('[role=img]').removeAttribute('aria-hidden')
      for (const p of picks.children) p.disabled = true
      btn.classList.add('chosen')
      if (x > y) game.won++
      if (x < y) game.lost++
      const over = game.won === 2 || game.lost === 2 || game.used.length >= ROUNDS
      const how = x === y ? `A tie: both have ${s.name} ${x}.` : `${s.name} ${x} against ${y}. ${x > y ? 'You win this one.' : 'Rival wins this one.'}`
      const end = game.won > game.lost ? 'You win the match!' : game.won < game.lost ? 'The rival wins the match.' : 'The match is a draw.'
      result.textContent = over ? `${how} ${end}` : how
      heading.textContent = score()
      say(result.textContent)
      const go = over ? button('Play again', () => play(mine), 'main') : button('Next round', round, 'main')
      next.append(...(over ? [button('My cards', list)] : []), go)
      go.focus({ preventScroll: true })
    }
  }

  back.addEventListener('click', () => goBack?.())
  dialog.querySelector('#deck-close').addEventListener('click', () => dialog.close())
  hooks.count(cards.length)
  return { list, keep, wear: hooks.wear, get open() { return dialog.open }, get current() { return current } }
}
