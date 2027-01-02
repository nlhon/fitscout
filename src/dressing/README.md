# Dressing room

Run `npm run dev` and open `/dressing.html`.

It opens in her closet. The racks and shelves hold only what she owns
(`FIRST_CLOSET` in `catalog.js` on a first visit). **Store** is the white view
with every item: tap to try on, `+` to add to the closet, **Wear it** to keep
what is being tried on. **Decorate** changes the room, and the round picture
opens characters, hairstyles and hair colors.

## Women and men

One store with two departments. `CLOSET` in `catalog.js` is the women's,
`CLOSET_MEN` the men's, and each has its own racks (`RACKS`, `RACKS_MEN`) and first
closet. The switch at the top of the store and in the character sheet changes the
department and who is dressed; `cross()` in `main.js` puts one side's person and
outfit aside and brings back the other's. Points and levels are shared. Each side
keeps its own closet (`decor` and `decorHim`); his starts in the Loft.

- Clothes never mix: `fits(id, him)` says whether a piece belongs to a side. Pieces
  listed with `shared()` are in both departments. Of her coats and jackets only the
  padded ones are for him; `WAS_HIS` are those he once had, which old cards leave out.
- Characters with `him: true` share one male body. They have only their own hair so
  far. `him-<name>/head.png` is the head as painted; `face.png` (no hair or beard) and
  `hair.png` are the same head in two layers, used when hair or skin takes another color.
- Women have four shapes too. A is the body as it is drawn, and a save or card without a
  shape means A. `HERS` in `shape.js` says how much further out each edge of B, C and D is,
  measured on the approved picture; her clothes widen with her, and her face never changes.
  Long skirts hang straight (`hidesLegs` in `art.js`).
- All men share one drawn body, the slim one (`lean`). His skin, tank and shorts come from the painted figure of each shape, `avatar/him-<shape>.png`, drawn on that slim outline and recolored to his skin. `HEAD` in `shape.js` places every man's head, with its hair and hat, as in the approved picture; the faces themselves are not touched. `TALLER` makes the two widest shapes taller, all in the legs. The other shapes in `BODIES` are that
  picture with its clothes on, widened line by line by `reshape()` in `shape.js`. New
  pieces are drawn for the slim body and fit every shape. Women have one shape so far.
- Men's looks at the end of `OUTFITS` open at the same levels as the women's. Only
  pieces with `star: true` are designer pieces.
- `HIS` in `judge.js` holds the rules that differ in menswear, such as black tie.

## Scenes

A challenge with a picture of its place (`scenes.js`) is played out there by
`scene.js` before its result: everyone walks in, the cards slide in and the marks
count up with the closest one last, and then the place reacts. A tap goes on, Skip
goes to the result, and people who ask for less motion get no scene. The card that
wins shows the place instead of the closet. To add one, put a picture of 941 x 1672
with an empty floor in `public/wardrobe/scenes` and describe it in `SCENES` under the
id of its challenge.

People walk in like models (`walk.js`). Nothing extra is drawn for it: `drawParts` in
`art.js` takes the finished figure apart, and every part is bent along joints. Pants
move with the legs, skirts and coats swing, and an arm stays still where a full skirt
or a sleeve hangs over it. A browser without WebGL 2 shows a simpler walk.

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
| `avatar/<character>/hair-back.png` | Her own hair behind the body, for characters with `hairBack: true`. |
| `avatar/<character>/lids.png` | The closed eyelids, for a blink. `lids-scarf.png` is the same cut to fit inside the headscarf, for characters with `scarf: true`. |
| `avatar/tuck-mask.png`, `him-tuck-mask.png` | Any solid shape. Tops are erased here when tucked in. Redraw it if your figure has a different pose. |
| `items/<id>.png` | The clothing item, in greys. This is the part that gets tinted. |
| `items/<id>.detail.png` | Optional. Buttons, soles, buckles: drawn on top in their own colors. |
| `items/<id>.back.png` | Optional, greys, for outerwear, dresses and men's collars. The part behind the figure, such as a coat lining or a train. |
| `items/<id>.open.png`, `.open.back.png` | For pieces with `opens`: the same piece worn open, and its lining behind her neck. Its sleeves must cover her arms, which are left out from the shoulders to the wrists. `over` in a look says which way it is worn (`wornOpen()`). |
| `items/<id>.him.png`, `.him.open.png`, each with `.back.png` and `.cut.png` | For pieces in `HIS`: a shared piece as it sits on the men's body. `.cut` is where his body would show beside it. A House of Nova look for him has `twin`, the id of hers, and opens with it. |
| `items/<id>.cut.png` | Menswear, for pieces with `cut: true`. Any solid shape: the body is erased here, so that no skin shows beside a sleeve, a leg or a shoe. Hats have none: how a man wears each one, and where his hair ends under it, is in `HIS_HATS` in the catalog. |
| `items/<id>.skin.png` | Sandals with `skin: true`: the bare foot between the straps, in greys. Grey 190 becomes the skin color. |
| `items/<id>.pair.png`, `.pair.detail.png` | Shoes: a pair seen from the side, for the closet shelf and the store. Also the whole belt, watch or bag, for pieces with `whole: true`. Any size. |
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

The light is added when an item is colored, so draw only outlines and folds.
`relief()` in `art.js` rounds each piece and lights it from the upper left, and
`FABRICS` in `catalog.js` says how much each cloth rounds, mirrors light and shows
its weave. `SHADOWS` in `art.js` is the shadow a piece throws on what is under it.

`npm run art` redraws only placeholders whose files are missing.
`npm run art -- --force` overwrites everything, **including your own art**.

The closet shows every item she owns that is not being worn, as things to drag.
`DECOR` lists the parts that can be decorated and `ROOM_PAINTS` their colors.
If your room has its rail or shelves elsewhere, move the positions in `ROOM` in
`catalog.js`. The figure stands at x 900 with feet near y 2020; a phone shows
roughly x 380 to 1420. `RACKS` says what can hang on the rail.
All her hats are on the Hats rack; the shelves show the first ones, except where a
button would cover them.

The art script draws everything standing straight, then bends it all into one
long-legged walking pose. `TALL`, `SLIM`, `SWAY` and `TIP` in the script control
how exaggerated it is, `HANGS` and `BENDS` place the arms, and `FRONT_LEG` and
`BACK_LEG` the walk. `PEOPLE` holds the skin colors. If your figure stands differently, update `FIGURE` in
`catalog.js`.

Shoes cut from a picture have `turn: [how far, how much longer]` in the catalog: her
own feet are turned out by that much (`turnFeet()`), and `<id>.cut.png` takes away
what would show beside the shoe.

`bootFit()` in `art.js` decides how tall boots meet trousers. Boots that are wide
enough at the top go around them; all others show only below the hem.

If you redraw the figure, `LEG_OUT` and `LEG_IN` in the art script show the leg
outline that the placeholder trousers, tights and boots are cut to cover.

## The player as an avatar

**Me** in the character sheet, and **Wear it** on a card, open `photo.js`. It
picks the closest face, hair and colors from the art above, so the avatar always
matches the game. It does not draw a new face. The player chooses
between the women's and the men's faces, and has one photo avatar in each department
(`me` and `meHim` in the save). Skin colors are `SKINS` in
`catalog.js`; `toned()` in `art.js` recolors `face.png` and `body.png`.

As a Claude artifact with the `sample` capability (images on), the photo is sent
to Claude once and the screen says so. Anywhere else the colors are guessed on
the phone and the photo goes nowhere. The photo is never stored.

## The style challenge

**Play** gives a brief: a role, a place, the weather, a goal and a hint. The
player has up to three minutes (or no timer) to get dressed from the whole wardrobe,
then sees her card next to a rival's. While she dresses, her own outfit and the
colors of her own clothes are put aside; they are what is saved, and they come back.

- `challenges.js` holds the challenges. Add one by adding a line.
- `party.js` is the game with friends: 2 to 4 players and one phone, three rounds
  (`ROUNDS`), a crowd favorite (`FAVORITE`). The same brief, clock and wardrobe for
  all, and nothing in it counts for the player's own points, clock or streak.
- `twists.js` keeps it fresh. The clock goes from 3:00 to 1:00 with each win and
  back with each loss (`record.form`), and the rival improves with it. From the
  third challenge a brief has a special request (`ASKS`), and from the fourth, the
  weather or the requests may change halfway. The rival gets the same ones. Only
  one House of Nova challenge is in each round of the draw, and none in the first.
- `judge.js` gives four marks out of 25: creativity, weather, event, and goal and
  best dressed. It uses fixed rules, not AI. `FACTS` says how warm and how dressy
  each piece is and what it says; add a line there for a new item (`unknown()`
  lists the ones without). Each lost point has a reason, and together they add up
  to 25. `judge.js` only counts, and gives each reason a key.
- Creativity rewards choices. A changed color or fabric counts only if it works with
  the outfit, a designer piece counts when it is mixed with basics, rich fabrics make
  up for quiet colors, and pieces not worn in the last five challenges add 2 points.
  The rival never gets those 2.
- `stylist.js` turns those keys into words (`explain()`). The voice is a senior
  designer who also knows the psychology of clothes: whole sentences in plain
  English that name the real pieces, colors and fabrics and always give the reason.
  No riddles or slogans. Keep it about the clothes, never the body. A hint never
  names the piece, color or fabric that would win the points: finding it is the game.
  Before adding a line, check that it cannot contradict another one on the same page.
- The result page opens with why the look works and the one thing that would help
  most. Then there is one line for each mark, with both scores. The other reasons
  and the style lesson open with a tap. Keep it that short.
- When the clock runs out, `timeUp()` in `main.js` offers 30 more seconds for 5 points
  or going on as she is. Nothing she made is lost.
- `alive.js` lets everyone breathe, tilt the head and let loose hair
  swing, blink (`avatar/<id>/lids.png`), and dip when something new goes on. It moves the layers that `paintFigure()`
  paints apart: hair behind, body and clothes, head with hat and glasses, bag. She holds
  still while a piece is edited, behind a window, and where the phone asks for less motion.
  `BLINKS` in `alive.js` is the order of slow and quick blinks and the pauses between them.
- A hairstyle turns with the head it is on, and from the jaw down it hangs straight
  (`hanging()` in `art.js`). Draw long hair hanging straight down.
- Undo keeps the last 40 steps (`noteStep()` in `main.js`) and starts afresh in each room.
- The rival wears the best of a few house looks. Each win adds one more to choose
  from, so rivals get better, up to a limit.

## Designer looks and levels

The wardrobe has two tiers. Basic pieces are open to everyone. Designer looks are
`OUTFITS` in `catalog.js`: each has a level, and its `painted` pieces open with it.

- `designer.js` has the points, `LEVELS`, and `hasLook()`, the only place that
  decides who has a look. Four looks come with the game, already in the closet;
  more open at each level from 2 to 8.
- A first score on a challenge counts in full, then only getting better does, plus
  10 for playing again and 25 for beating the rival. Losing still earns points, and
  points are never taken away or left to chance.
- Locked looks can be tried on in the store, not kept, worn in challenges, or
  worn from a card. New ones go straight to the closet, shown with the result.
- A tab with designer pieces has a Designer chip. In a challenge the Designer tab
  shows single pieces, the player's own first and the locked ones after them.
- Designer pieces give no extra points. Rivals use only
  what the player has.
- To sell looks later, `record.granted` already opens a look by id. It is kept in the
  browser, where anyone can change it, so real sales need accounts and a server
  that checks each purchase.

## House of Nova

Designer is how special a look is; a house is who made it. House of Nova has its
own boutique in the Designer tab, and its pieces are also in the other tabs, under
its name.

- `HOUSE` in `catalog.js` has the name, the line and the drops. Add a drop there, its
  looks to `OUTFITS` with the drop id, and its pieces to `CLOSET` with `nova()`.
- `nova()` pieces come in a few set colors (`WAYS`), without prints. `cleanLook()`
  turns any other color, from an old save or a trade code, into the first one.
- Each drop has one look with level `null`. It is earned with 70 points or more in
  the drop's challenge (`drop` and `hero` in `challenges.js`).
- House pieces score like any other piece.

## Cards

A card holds a character with her hair, an outfit and a name. It is shown in the
closet of whoever is looking at it. Its four words (weather, dress, mood and
color) are worked out from the outfit in `traits()` in `judge.js`, so they cannot be edited separately. The
picture can be saved or shared from **Share or trade**. A trade code contains the whole look, which means trading makes a copy: there is
no server, so nothing proves that a card is rare or who owns it. Codes use item
ids and the positions of the name words, so do not rename ids or reorder names
once people have cards.

## Adding an item

Add a line to `CLOSET` in `catalog.js` with an id that matches the file name.
Set `detail: true` or `back: true` if those PNGs exist, and `tuck: true` for
tops that can be tucked. `bare: true` hides the base layer's straps.
`painted: true` is for art cut from a painted picture, which has its own light and
folds, so the game adds less. Colors come from the names in `color.js`.
Characters, prints and fabrics are listed in `catalog.js`. All characters share
one pose, so every item fits all of them.

The dabs on the palette are `PAINTS` in `color.js`. Dragging one into the middle
stirs it into the current color.

The stacking order is `DRAW_ORDER` in `catalog.js`.

## Data

No account and no network calls beyond the page's own files, except the photo
likeness described above when Claude is available. The character,
the clothes, the closet, points and which tips were seen are kept in this browser's local storage.
So are saved cards and the best results in challenges. Card names are picked from a list, never typed.
A look dressed for a challenge, yours or the rival's, is called after that challenge instead.

## Sound

`sound.js` makes every sound from tones and noise, so there are no sound files.
Each piece that goes on is one note higher, and a whole outfit rings. The big
sounds are kept for a win and a new level, and losing ends on an open note. The
speaker button turns all of it off, and this browser remembers it.

A challenge in progress is saved every two seconds, alone or with friends, and goes on
after a reload (`keepGame()` and `resumeGame()` in main.js). Phones reload a page that
takes too much memory, so `load()` in art.js keeps only the latest 160 MB of pictures,
and the store draws a tile when it comes into view.
