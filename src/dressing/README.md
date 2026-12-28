# Dressing room

Run `npm run dev` and open `/dressing.html`.

It opens in her closet. The racks and shelves hold only what she owns
(`FIRST_CLOSET` in `catalog.js` on a first visit). **Store** is the white view
with every item: tap to try on, `+` to add to the closet, **Wear it** to keep
what is being tried on. **Decorate** changes the room, and the round picture
opens characters, hairstyles and hair colors.

## Replacing the placeholder art

Every picture is a transparent PNG in `public/wardrobe`. Save yours over the
placeholder with the same name; no code changes are needed.

| Slot | What it is |
| --- | --- |
| `avatar/<character>/body.png`, `head.png` | One folder per character, in full color. The head, with any hair that falls in front, is cut off at the jaw; the neck belongs to the body, so collars sit under the chin. An optional `hair-back.png` goes behind the body: add `hairBack: true` in `catalog.js`. |
| `avatar/<character>/bare.png` | The body again with no straps on the base layer, worn under items with `bare: true`. |
| `avatar/<character>/face.png` | The same face with no hair and a plain forehead, for wearing other hairstyles. |
| `avatar/<character>/loose.png` | The head without its scarf, for characters with `scarf: true`. |
| `hair/<style>.png`, `<style>.back.png` | A hairstyle in greys, in front of the face and behind the body. Drawn 1000 wide for a head facing forward, eyes at 500, 300. **Grey 190** becomes the hair color. |
| `hair/<style>.skin.png` | The skin that shows in the partings, in greys, for styles with `skin: true`. |
| `hair/<style>.side.png`, `.side.back.png`, `.side.skin.png` | The same style drawn in profile, looking right, the eye at 500, 300. For styles with `side: true`, on characters with a `side` fit. |
| `avatar/<character>/hair-back.png` | Her own hair behind the body, for characters with `hairBack: true`. |
| `avatar/tuck-mask.png` | Any solid shape. Tops are erased here when tucked in. Redraw it if your figure has a different pose. |
| `items/<id>.png` | The clothing item, in greys. This is the part that gets tinted. |
| `items/<id>.detail.png` | Optional. Buttons, soles, buckles: drawn on top in their own colors. |
| `items/<id>.back.png` | Optional, greys. The part behind the figure, such as a coat lining. |
| `items/<id>.pair.png`, `.pair.detail.png` | Shoes only: a pair seen from the side, for the closet shelf and the store. Any size. |
| `prints/<name>.png` | A repeating transparent tile in its own colors, laid over the tinted cloth. |
| `rooms/<part>.png` | The closet in see-through layers of the same size, 3:4. `wall`, `floor`, `inside` and `furniture` are in greys and take any color; the others keep theirs. `paper-*` and `rug-*` are choices. |
| `rooms/<style>-wall.png`, `-floor.png`, `-room.png` | The other styles of closet, in full color, back to front. Choosing a paint recolors the wall or floor by its light and dark. Keep the rail, hat shelf, chest and shoe shelves where `ROOM` has them. |
| `fabrics/<name>.png` | A small repeating grey texture. Mid grey (128) means no change. |

Rules for the drawings:

- Draw everything on the same canvas, **1000 x 2240** or a multiple of it, with
  the item placed where it sits on the figure. Do not crop.
- The heads are finished pictures and the art script never touches them. If a new
  head faces another way, set where its glasses, hats and hair sit in `CHARACTERS`.
  Styles with `sheet: true` are drawn on a head that looks slightly right; `fit`
  places them on each head, and `turned` flips them for one that looks left.
- The hairstyles are cut from the same illustrations as the heads, so that they
  match. The script never draws hair.
- Paint tintable parts in greys. **Grey 220** becomes exactly the chosen color,
  darker greys become folds, lighter greys become highlights.

`npm run art` redraws only placeholders whose files are missing.
`npm run art -- --force` overwrites everything, **including your own art**.

The closet shows every item she owns that is not being worn, as things to drag.
`DECOR` lists the parts that can be decorated and `ROOM_PAINTS` their colors.
If your room has its rail or shelves elsewhere, move the positions in `ROOM` in
`catalog.js`. The figure stands at x 900 with feet near y 2020; a phone shows
roughly x 380 to 1420. `RACKS` says what can hang on the rail.

The art script draws everything standing straight, then bends it all into one
long-legged walking pose. `TALL`, `SLIM`, `SWAY` and `TIP` in the script control
how exaggerated it is, `HANGS` and `BENDS` place the arms, and `FRONT_LEG` and
`BACK_LEG` the walk. `PEOPLE` holds the skin colors. If your figure stands differently, update `FIGURE` in
`catalog.js`.

If you redraw the figure, `LEG_OUT` and `LEG_IN` in the art script show the leg
outline that the placeholder trousers, tights and boots are cut to cover.

## The player as an avatar

**Me** in the character sheet, and **Wear it** on a card, open `photo.js`. It
picks the closest face, hair and colors from the art above, so the avatar always
matches the game. It does not draw a new face. Skin colors are `SKINS` in
`catalog.js`; `toned()` in `art.js` recolors `face.png` and `body.png`.

As a Claude artifact with the `sample` capability (images on), the photo is sent
to Claude once and the screen says so. Anywhere else the colors are guessed on
the phone and the photo goes nowhere. The photo is never stored.

## The match

Three rounds, each with a theme. The player brings three cards; a card and a
number can each be used once. A round's score is the number plus `CLUE` points
for each thing the theme asks for. The house lends cards to a player who has
fewer than three. Themes are kept until a match starts, so there is time to dress
for them. The winner keeps one of the rival's cards. A rival card that is only
saved is an Idea: it can be looked at and worn, not played.

All of it is in `rules.js`: `explain()` gives the four numbers and their reasons,
`THEMES` the themes. `RIVAL` in `deck.js` sets how hard the rival tries.

## Cards

A card holds a character with her hair, an outfit and a name. It is shown in the
closet of whoever is looking at it. Its points are worked out from
the outfit in `points()` in `rules.js`, so they cannot be edited separately. A rival's card
won in a match is marked Rival. The
picture can be saved or shared from **Share or trade**. A trade code contains the whole look, which means trading makes a copy: there is
no server, so nothing proves that a card is rare or who owns it. Codes use item
ids and the positions of the name words, so do not rename ids or reorder names
once people have cards.

## Adding an item

Add a line to `CLOSET` in `catalog.js` with an id that matches the file name.
Set `detail: true` or `back: true` if those PNGs exist, and `tuck: true` for
tops that can be tucked. `bare: true` hides the base layer's straps, and
`fresh: true` marks it New in the store: take that off when it no longer is. Colors come from the names in `color.js`.
Characters, prints and fabrics are listed in `catalog.js`. All characters share
one pose, so every item fits all of them.

The dabs on the palette are `PAINTS` in `color.js`. Dragging one into the middle
stirs it into the current color.

The stacking order is `DRAW_ORDER` in `catalog.js`.

## Data

No account and no network calls beyond the page's own files, except the photo
match described above when Claude is available. The character,
the clothes, the closet and which tips were seen are kept in this browser's local storage.
So are saved cards and the themes of the next match. Card names are picked from a list, never typed.
