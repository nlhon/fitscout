# Dressing room

Run `npm run dev` and open `/dressing.html`.

## Replacing the placeholder art

Every picture is a transparent PNG in `public/wardrobe`. Save yours over the
placeholder with the same name; no code changes are needed.

| Slot | What it is |
| --- | --- |
| `avatar/body.png`, `avatar/head.png`, `avatar/hair-back.png` | The figure, in full color. The head is separate so collars sit under the chin. |
| `avatar/tuck-mask.png` | Any solid shape. Tops are erased here when tucked in. Redraw it if your figure has a different pose. |
| `items/<id>.png` | The clothing item, in greys. This is the part that gets tinted. |
| `items/<id>.detail.png` | Optional. Buttons, soles, buckles: drawn on top in their own colors. |
| `items/<id>.back.png` | Optional, greys. The part behind the figure, such as a coat lining. |
| `fabrics/<name>.png` | A small repeating grey texture. Mid grey (128) means no change. |

Rules for the drawings:

- Draw everything on the same canvas, **1000 x 1800** or a multiple of it, with
  the item placed where it sits on the figure. Do not crop.
- Paint tintable parts in greys. **Grey 220** becomes exactly the chosen color,
  darker greys become folds, lighter greys become highlights.

`npm run art` redraws only placeholders whose files are missing.
`npm run art -- --force` overwrites everything, **including your own art**.

## Adding an item

Add a line to `CLOSET` in `catalog.js` with an id that matches the file name.
Set `detail: true` or `back: true` if those PNGs exist, and `tuck: true` for
tops that can be tucked. Colors come from the names in `color.js`.

The stacking order is `DRAW_ORDER` in `catalog.js`.

## Data

No account and no network calls beyond the page's own files. The current outfit
and whether the tip was seen are kept in this browser's local storage.
