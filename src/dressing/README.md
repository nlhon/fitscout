# Dressing room

Run `npm run dev` and open `/dressing.html`.

## Replacing the placeholder art

Every picture is a transparent PNG in `public/wardrobe`. Save yours over the
placeholder with the same name; no code changes are needed.

| Slot | What it is |
| --- | --- |
| `avatar/<character>/body.png`, `head.png`, `hair-back.png` | One folder per character, in full color. The head, with any hair that falls in front, is separate so collars sit under the chin. |
| `avatar/tuck-mask.png` | Any solid shape. Tops are erased here when tucked in. Redraw it if your figure has a different pose. |
| `items/<id>.png` | The clothing item, in greys. This is the part that gets tinted. |
| `items/<id>.detail.png` | Optional. Buttons, soles, buckles: drawn on top in their own colors. |
| `items/<id>.back.png` | Optional, greys. The part behind the figure, such as a coat lining. |
| `prints/<name>.png` | A repeating transparent tile in its own colors, laid over the tinted cloth. |
| `rooms/closet.png` | The empty room behind a finished look, 1800 x 2400, in full color. |
| `fabrics/<name>.png` | A small repeating grey texture. Mid grey (128) means no change. |

Rules for the drawings:

- Draw everything on the same canvas, **1000 x 1800** or a multiple of it, with
  the item placed where it sits on the figure. Do not crop.
- Paint tintable parts in greys. **Grey 220** becomes exactly the chosen color,
  darker greys become folds, lighter greys become highlights.

`npm run art` redraws only placeholders whose files are missing.
`npm run art -- --force` overwrites everything, **including your own art**.

The room is filled at the moment of the reveal with clothes that are not being
worn, restyled ones first. If your room has its rail or shelves elsewhere, move
the positions in `ROOM` in `catalog.js`. The figure stands at x 900 with feet
near y 2020; a phone shows roughly x 360 to 1440.

## Adding an item

Add a line to `CLOSET` in `catalog.js` with an id that matches the file name.
Set `detail: true` or `back: true` if those PNGs exist, and `tuck: true` for
tops that can be tucked. Colors come from the names in `color.js`.
Characters, prints and fabrics are listed in `catalog.js`. All characters share
one pose, so every item fits all of them.

The dabs on the palette are `PAINTS` in `color.js`. Dragging one into the middle
stirs it into the current color.

The stacking order is `DRAW_ORDER` in `catalog.js`.

## Data

No account and no network calls beyond the page's own files. The character,
the outfit and which tips were seen are kept in this browser's local storage.
