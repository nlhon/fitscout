// Everything the closet knows about. To add an item, drop its PNG in
// public/wardrobe/items/<id>.png and add a line here. See README.md.

export const CANVAS = { w: 1000, h: 2240 }
// Where the figure is in it, from the top of the hair to the toes.
export const FIGURE = { x: 230, y: 30, w: 540, h: 2140, chin: 408, waist: 790, ankle: 1900, floor: 2152 }

// Fixed draw order, back to front. An item is drawn at its slot's place;
// "slot.back" is the optional piece that sits behind the figure.
export const DRAW_ORDER = [
  'avatar/hair-back',
  'outer.back',
  'top.back',
  'dress.back',
  'avatar/body',
  'legwear',
  'bracelet.under',
  'shoes',
  'gloves',
  'top.tucked',
  'bottom',
  'dress',
  'top.over',
  'vest',
  'belt',
  'necklace',
  'outer',
  'bracelet',
  'scarf',
  'avatar/parting',
  'avatar/head',
  'earrings',
  'avatar/hair',
  'glasses',
  'hat',
  'bag',
]

// Folders in public/wardrobe/avatar. body.png and head.png are the figure as
// painted; face.png is the same face with no hair, for wearing another style;
// loose.png is the head without its scarf. Add hairBack: true if there is also
// a hair-back PNG, drawn behind the body.
// The heads face different ways, so each says how things sit on it.
// glasses, hat: [x and y of the middle of the eyes or brow, width, height, tilt].
// hair: [x, y, width to the left and right of that, height, tilt].
// fit: the same for the styles with sheet: true. turned: she looks to the left,
// so those are turned round.
// color, skin: her own hair and skin color. scarf: she was painted wearing one.
// earrings: the pair she was painted with. ears: where a pair hangs, on her left and
// right in the picture: [x, y, the edge of her cheek if the earring goes behind it].
// earsOwn: the same under her own hair, and earsScarf under her scarf, where that differs.
export const CHARACTERS = [
  { id: 'copper', ears: [[386, 331, [[379, 290], [385, 325], [391, 345], [399, 362], [415, 382], [435, 398], [452, 412]]], [547, 326]], earsOwn: [[388, 336, [[379, 290], [387, 325], [392, 345], [400, 365], [415, 382], [435, 398], [452, 412]]], [541, 340]], look: 'copper waves', hairBack: true, glasses: [452, 296, 1.16, 1.16, -0.23], hat: [474, 196, 1.12, 1.04, -0.17], hair: [452, 303, 0.97, 1.03, 1.1, -0.23], fit: [449, 296, 1.15, 1.03, 1.02, -0.17], turned: true, color: [214, 84, 40], skin: [239, 191, 164] },
  { id: 'fringe', earrings: 'tortoise-hoops', ears: [[421, 342, [[418, 300], [420, 325], [424, 340], [428, 350], [433, 360], [441, 372], [449, 382], [470, 398]]], [590, 342, [[596, 300], [594, 325], [590, 340], [582, 358], [569, 374], [556, 390], [540, 398]]]], look: 'green eyes and freckles', hairBack: true, glasses: [508, 306, 1.28, 1.24, 0], hat: [504, 214, 1.24, 1.16, 0], hair: [508, 313, 1, 1, 1, 0], fit: [510, 303, 1.04, 1.12, 1.05, 0], color: [92, 58, 54], skin: [247, 220, 205] },
  { id: 'bun', earrings: 'carved-drops', ears: [[431, 347], [557, 345, [[562, 325], [551, 352], [540, 377], [529, 393], [515, 404]]]], earsScarf: [[431, 347, [[400, 330], [400, 359], [470, 359], [471, 360]]], [557, 345, [[566, 325], [566, 359], [553, 359], [540, 377], [529, 393], [515, 404]]]], look: 'big black curls and rose earrings', scarf: true, hairBack: true, glasses: [505, 303, 0.88, 0.96, -0.06], hat: [478, 232, 1.16, 1.14, -0.04], hair: [505, 312, 0.76, 0.62, 0.97, -0.05], fit: [508, 304, 0.89, 0.97, 0.95, -0.05], color: [52, 42, 36], skin: [203, 123, 88] },
  { id: 'silver', earrings: 'amber-drops', ears: [[423, 332], [568, 350, [[571, 342], [567, 353], [557, 368], [545, 384], [530, 400]]]], look: 'silver hair and gold earrings', scarf: true, hairBack: true, glasses: [516, 296, 1.12, 1.12, -0.03], hat: [490, 190, 1.3, 1.3, 0.04], hair: [516, 303, 1.12, 0.68, 1.07, -0.03], fit: [507, 297, 1.02, 1.17, 1.02, -0.03], color: [226, 221, 214], skin: [242, 170, 118] },
  { id: 'raven', earrings: 'gold-hoops', ears: [[400, 316], [556, 350, [[566, 332], [555, 350], [541, 368], [528, 384], [515, 394]]]], earsOwn: [[400, 316], [561, 353, [[571, 335], [567, 347], [561, 358], [552, 367], [541, 378], [530, 386], [518, 395]]]], look: 'long black hair and gold hoops', hairBack: true, glasses: [516, 293, 1.0, 1.04, 0.14], hat: [496, 190, 1.2, 1.12, 0.1], hair: [519, 300, 1.12, 0.78, 1.05, 0.12], fit: [517, 291, 1.12, 1.2, 1.05, 0.2], color: [54, 44, 42], skin: [241, 168, 117] },
  // The men share one body and clothes of their own. They have only the hair they were painted
  // with, but it is a picture apart, so that hair and skin can take other colors.
  { id: 'him-curls', him: true, look: 'brown curls and a mustache', glasses: [456, 215, 0.78, 0.88, -0.08], head: [395, 597, 64], color: [72, 46, 36], skin: [218, 136, 85] },
  { id: 'him-crop', him: true, look: 'short black curls', glasses: [459, 210, 0.78, 0.88, -0.03], head: [396, 601, 74], color: [46, 38, 38], skin: [152, 83, 50] },
  { id: 'him-parted', him: true, look: 'black hair parted in the middle', glasses: [547, 216, 0.78, 0.88, 0.06], head: [612, 408, 70], color: [52, 44, 42], skin: [238, 166, 114] },
  { id: 'him-copper', him: true, look: 'copper curls and freckles', glasses: [454, 210, 0.78, 0.88, -0.08], head: [392, 597, 62], color: [176, 78, 36], skin: [232, 154, 110] },
  { id: 'him-locs', him: true, look: 'black locs and a beard', glasses: [563, 208, 0.78, 0.88, 0.06], head: [620, 422, 64], color: [52, 41, 38], skin: [165, 92, 51] },
  { id: 'him-waves', him: true, look: 'brown waves and a beard', glasses: [560, 209, 0.78, 0.88, 0.06], head: [619, 411, 68], color: [98, 64, 46], skin: [221, 142, 91] },
  { id: 'him-fade', him: true, look: '360 waves and a clean fade', glasses: [565, 209, 0.78, 0.88, 0.04], head: [620, 424, 80], color: [52, 42, 40], skin: [160, 91, 54] },
  { id: 'him-long', him: true, look: 'long black hair', glasses: [562, 212, 0.78, 0.88, 0.07], head: [624, 410, 70], color: [56, 46, 44], skin: [237, 170, 123] },
  { id: 'him-fringe', him: true, look: 'a textured black crop and a mustache', glasses: [561, 209, 0.78, 0.88, 0.06], head: [622, 407, 64], color: [52, 42, 38], skin: [221, 145, 95] },
  { id: 'him-buzz', him: true, look: 'a bleached buzz cut', glasses: [561, 206, 0.78, 0.88, 0.08], head: [620, 421, 78], color: [226, 192, 150], skin: [237, 172, 134] },
  { id: 'him-afro', him: true, look: 'a round black afro', glasses: [562, 211, 0.78, 0.88, 0.08], head: [622, 416, 58], color: [44, 36, 35], skin: [181, 107, 62] },
  { id: 'him-mullet', him: true, look: 'a wavy auburn mullet', glasses: [562, 212, 0.78, 0.88, 0.08], head: [621, 408, 68], color: [120, 68, 42], skin: [235, 160, 118] },
  { id: 'him-bun', him: true, look: 'black hair in a bun and a goatee', glasses: [572, 209, 0.78, 0.88, 0.07], head: [631, 418, 68], color: [58, 46, 41], skin: [204, 129, 77] },
  { id: 'him-rows', him: true, look: 'cornrows and a short beard', glasses: [562, 205, 0.78, 0.88, 0.06], head: [622, 414, 66], color: [62, 50, 44], skin: [193, 117, 72] },
  { id: 'him-bald', him: true, look: 'a shaved head and a beard', glasses: [556, 201, 0.78, 0.88, 0.06], head: [617, 436, 83], color: [52, 40, 32], skin: [190, 114, 66] },
]
// The bodies he can have; shape.js knows how wide they are. usual: the one he has until
// someone chooses. Cards and saves name only the others.
export const BODIES = [{ id: 'lean', name: 'Lean' }, { id: 'athletic', name: 'Athletic', usual: true }, { id: 'broad', name: 'Broad' }, { id: 'full', name: 'Full' }]
export const bodyOf = ({ who, shape }) => (isHim(who) ? shape ?? BODIES.find((b) => b.usual).id : null)
/** What she wears before anyone chooses anything: the earrings she was painted with. */
export const ownPair = (who) => { const { earrings } = CHARACTERS.find((c) => c.id === who) ?? {}; return earrings ? { earrings } : {} }
/** Whether an outfit has any clothes in it: earrings alone are none. */
export const isDressed = (worn) => Object.keys(worn).some((slot) => slot !== 'earrings')
export const isHim = (who) => !!CHARACTERS.find((c) => c.id === who)?.him
/** Whether an item is made for this side: the men's (true) or the women's. */
export const fits = (id, him) => { const { for: whose = 'her' } = ITEMS.get(id); return whose === 'all' || (whose === 'him') === him }
// Characters that are no longer in the game, and who stands in for them, so
// that old looks and trade codes still open.
export const RETIRED = { curls: { who: 'bun', skin: 'caramel', hair: 'afro' } }
// public/wardrobe/hair/<id>.png in front of the face, <id>.back.png behind the
// body. In greys, for a head that faces forward with its eyes at 500, 300.
// 'own' is the hair she was painted with, and 'scarf' the same under a scarf.
// skin: <id>.skin.png is the skin that shows in the partings.
// skin: there is also a picture of the partings.
// sheet: drawn on a head that looks to the right, with the eyes level and their
// middle at 500, 300.
export const HAIR = [
  { id: 'own', name: 'Her own' },
  { id: 'scarf', name: 'Head scarf' },
  { id: 'waves', name: 'Loose waves', sheet: true },
  { id: 'curly', name: 'Big curls', sheet: true },
  { id: 'swept', name: 'Swept back', sheet: true },
  { id: 'long', name: 'Side part', sheet: true },
  { id: 'sleek', name: 'Shoulder', sheet: true },
  { id: 'fringe', name: 'Fringe', sheet: true },
  { id: 'afro', name: 'Afro' },
  { id: 'flow', name: 'Long waves', sheet: true },
  { id: 'silk', name: 'Long straight', sheet: true },
  { id: 'coils', name: 'Long curls', sheet: true },
  { id: 'braids', name: 'Box braids', sheet: true, skin: true },
  { id: 'ringlets', name: 'Curly braids', sheet: true, skin: true },
  { id: 'locs', name: 'Locs', skin: true },
  { id: 'bob', name: 'Bob', sheet: true },
  { id: 'crop', name: 'Short curls', sheet: true },
  { id: 'knots', name: 'Bantu knots', sheet: true, skin: true },
]
// Skin colors for an avatar made to look like the player. Only add to the end.
export const SKINS = [
  { id: 'porcelain', name: 'Porcelain', rgb: [250, 226, 212] },
  { id: 'fair', name: 'Fair', rgb: [245, 209, 186] },
  { id: 'light', name: 'Light', rgb: [238, 190, 160] },
  { id: 'golden', name: 'Golden', rgb: [232, 176, 128] },
  { id: 'tan', name: 'Tan', rgb: [212, 150, 106] },
  { id: 'caramel', name: 'Caramel', rgb: [192, 124, 86] },
  { id: 'bronze', name: 'Bronze', rgb: [164, 100, 68] },
  { id: 'brown', name: 'Brown', rgb: [132, 78, 54] },
  { id: 'deep', name: 'Deep', rgb: [102, 60, 44] },
  { id: 'ebony', name: 'Ebony', rgb: [76, 46, 38] },
]
export const HAIR_COLORS = [
  { id: 'black', name: 'Black', rgb: [46, 41, 42] },
  { id: 'brown', name: 'Brown', rgb: [104, 66, 46] },
  { id: 'chestnut', name: 'Chestnut', rgb: [146, 72, 44] },
  { id: 'copper', name: 'Copper', rgb: [214, 84, 40] },
  { id: 'honey', name: 'Honey', rgb: [204, 146, 74] },
  { id: 'blonde', name: 'Blonde', rgb: [234, 201, 132] },
  { id: 'silver', name: 'Silver', rgb: [222, 218, 212] },
  { id: 'pink', name: 'Pink', rgb: [240, 134, 172] },
  { id: 'plum', name: 'Plum', rgb: [132, 58, 116] },
  { id: 'blue', name: 'Blue', rgb: [66, 104, 184] },
  { id: 'green', name: 'Green', rgb: [62, 138, 104] },
]
// Where glasses and hats are drawn in their own pictures.
export const HEAD_SPOTS = { glasses: [500, 296], hat: [500, 200] }

// How each hat is worn by a man, whose head is [its front, its back, its top] at the
// height of a hat. room: the left and right end of the part of the hat that the head
// is in. from: the top of that part, and its lowest point above the face. low: how far
// above his eyes that point comes. sides: how low it is at its left and right end. back: how much it leans back over the ear, in degrees.
export const HIS_HATS = {
  'wide-brim-hat': { room: [398, 603], from: [90, 243], sides: [236, 250], low: 36, back: 4 },
  beret: { room: [385, 622], from: [102, 193], sides: [214, 222], low: 74, back: 8 },
  'bucket-hat': { room: [398, 603], from: [106, 240], sides: [262, 262], low: 40, back: 4 },
  'ball-cap': { room: [388, 612], from: [112, 248], sides: [252, 252], low: 32, back: 5 },
  'stitch-cap': { room: [393, 627], from: [70, 262], sides: [196, 243], low: 20, back: 4 },
  'rib-beanie': { room: [362, 626], from: [76, 250], sides: [284, 274], low: 48, back: 6 },
  'newsboy-cap': { room: [368, 622], from: [76, 267], sides: [238, 254], low: 20, back: 4 },
  'felt-fedora': { room: [396, 604], from: [80, 265], sides: [246, 246], low: 24, back: 3 },
}

// The closet. Positions are in its own pixels, 1800 x 2400.
export const ROOM = {
  w: 1800,
  h: 2400,
  origin: { x: 490, y: 256 }, // where the figure's canvas starts
  scale: 0.82, // and how big it is
  rail: { y: 402, drop: 44, scale: 0.56, squash: 0.58, step: 104, at: [456, 562, 668, 1132, 1238, 1344], hats: { step: 150, at: [490, 646, 1160, 1316] } },
  // Boxes to fit things into: centre x, bottom y, width, height.
  hats: [[520, 300, 190, 112], [1272, 300, 190, 112], [1216, 1318, 180, 120]],
  bags: [[466, 1332, 110, 190], [590, 1332, 110, 190]],
  shoes: [[1244, 1560, 254, 200], [1244, 1814, 254, 212]],
}

// How the closet can be decorated: public/wardrobe/rooms/<part>.png, in this
// order. Parts with colors are drawn in greys; the rest keep their own.
// style: only in that style of closet. file: the picture, if not <part>.png.
// own: painted in full color, which is the first choice. The two colors are for
// its button.
const COZY = [
  { id: 'wall', name: 'Wall', color: 'Pink 18' },
  { id: 'paper', name: 'Wallpaper', pick: 'roses', options: { plain: 'Plain', roses: 'Roses', stripes: 'Stripes', stars: 'Stars' } },
  { id: 'floor', name: 'Floor', color: 'mix:55,0.11,0.64 50' },
  { id: 'inside', name: 'Inside', color: 'mix:188,0.06,0.75 50' },
  { id: 'furniture', name: 'Shelves', color: 'Sand 10' },
  { id: 'trim', name: 'Frame' },
  { id: 'lights', name: 'Lights', pick: 'on' },
  { id: 'rug', name: 'Rug', pick: 'stripes', options: { none: 'None', stripes: 'Stripes', checks: 'Checks', round: 'Round' } },
  { id: 'cat', name: 'Cat', pick: 'on' },
  { id: 'plant', name: 'Plant', pick: 'on' },
]
const painted = (style, wall, floor) => [
  { id: `${style}-wall`, name: 'Wall', color: 'painted', own: wall },
  { id: `${style}-floor`, name: 'Floor', color: 'painted', own: floor },
  { id: `${style}-room` },
  { id: `${style}-rug`, name: 'Rug', file: 'rug', pick: 'none', options: COZY.find((d) => d.id === 'rug').options },
  { id: `${style}-cat`, name: 'Cat', file: 'cat', pick: 'off' },
].map((d) => ({ ...d, style }))
export const DECOR = [
  { id: 'style', name: 'Style', pick: 'cozy', options: { cozy: 'Cozy', glass: 'Glass', gallery: 'Gallery', boutique: 'Boutique', loft: 'Loft', study: 'Study', court: 'Court' } },
  ...COZY.map((d) => ({ ...d, style: 'cozy' })),
  ...painted('glass', ['#77a3a0', '#d9c8b2'], ['#fbf1e6', '#c9bcae']),
  ...painted('gallery', ['#9fac98', '#e6c4aa'], ['#dbb79c', '#f7e9d8']),
  ...painted('boutique', ['#e6dcc4', '#f6efe2'], ['#e4e7e3', '#fbf8f2']),
  // Drawn for the men, who start in the first one. Everyone can pick from all of them.
  ...painted('loft', ['#d3ccc3', '#ff8a3c'], ['#a9a49d', '#c4bfb7']),
  ...painted('study', ['#2f5a49', '#c9973f'], ['#b57d4e', '#7f5230']),
  ...painted('court', ['#f4ead8', '#2f63d6'], ['#e2b271', '#f2673a']),
]
// The parts of a closet in its style. The first is the style itself.
export const decorParts = ({ style }) => DECOR.filter((d) => !d.style || d.style === style)
// Paint for the parts that take color: a color from color.js and a shade.
export const ROOM_PAINTS = ['Grey 3', 'Grey 45', 'Grey 88', 'Sand 10', 'Camel 45', 'Cocoa 60', 'Rose 22', 'Pink 18', 'Magenta 45', 'Tomato 48', 'mix:55,0.11,0.64 50', 'Yellow 28', 'Sage 40', 'Emerald 58', 'mix:188,0.06,0.75 50', 'Azure 24', 'Cobalt 58', 'Violet 30']

// Repeating tiles in public/wardrobe/prints, drawn in their own colors.
// flip: turn white marks dark when the cloth itself is pale.
export const PRINTS = {
  plain: { name: 'Plain' },
  leopard: { name: 'Leopard' },
  dots: { name: 'Dots', flip: true },
  stripes: { name: 'Stripes', flip: true },
  check: { name: 'Check', flip: true },
  floral: { name: 'Floral' },
  brush: { name: 'Brushstroke' },
}

// Head to toe, for the rail of worn items.
export const RAIL_ORDER = ['hat', 'glasses', 'earrings', 'necklace', 'scarf', 'outer', 'vest', 'top', 'dress', 'belt', 'bottom', 'legwear', 'shoes', 'gloves', 'bracelet', 'bag']

// Putting on the first takes off the others.
export const CONFLICTS = { dress: ['top', 'bottom'], top: ['dress'], bottom: ['dress'] }

// texture: file in public/wardrobe/fabrics. grain: how strongly it shows.
// contrast: depth of the drawn folds. gloss: strength of the drawn highlights.
// volume: how much it rounds from light into shadow. shine: how much it mirrors
// the light.
export const FABRICS = {
  cotton: { name: 'Cotton', texture: 'cotton', grain: 0.24, contrast: 1, gloss: 0.4, volume: 0.3 },
  linen: { name: 'Linen', texture: 'linen', grain: 0.42, contrast: 1, gloss: 0.3, volume: 0.28 },
  denim: { name: 'Denim', texture: 'denim', grain: 0.42, contrast: 1.1, gloss: 0.5, volume: 0.32 },
  silk: { name: 'Silk', texture: 'silk', grain: 0.5, contrast: 1.35, gloss: 1.1, volume: 0.55, shine: 0.42 },
  wool: { name: 'Wool', texture: 'wool', grain: 0.5, contrast: 0.9, gloss: 0.3, volume: 0.34 },
  knit: { name: 'Knit', texture: 'knit', grain: 0.6, contrast: 0.95, gloss: 0.35, volume: 0.36 },
  leather: { name: 'Leather', texture: 'leather', grain: 0.5, contrast: 1.35, gloss: 1, volume: 0.5, shine: 0.5 },
  metal: { name: 'Metal', contrast: 1.6, gloss: 2, volume: 0.45, shine: 0.6 },
  enamel: { name: 'Enamel', contrast: 1, gloss: 1.2, volume: 0.3, shine: 0.45 },
  sheer: { name: 'Sheer', contrast: 1, gloss: 0.4, volume: 0.35, alpha: 0.72 },
  opaque: { name: 'Opaque', contrast: 1, gloss: 0.4, volume: 0.35 },
}

const CLOTH = ['cotton', 'linen', 'silk', 'denim', 'wool']
const WARM = ['knit', 'wool', 'cotton']
const COAT = ['wool', 'cotton', 'denim', 'leather', 'linen']
const SHOE = ['leather', 'cotton', 'silk', 'denim']
const METAL = ['metal', 'enamel']

// Each item: id, name, fabrics (first is the default), color, shade 0-100,
// then flags. detail / back say that the extra PNG exists; print is the print
// it starts with.
const item = (id, name, fabrics, color, shade, flags = {}) => ({ id, name, fabrics, color, shade, ...flags })
const D = { detail: true }
const B = { back: true }
const T = { tuck: true }
// Has a second set of drawings, .open and .open.back, for wearing it open.
const O = { opens: ['Closed', 'Open'] }
// The pieces that everyone can wear and that have drawings of their own for him:
// <id>.him, with .open, .back and .cut beside it. 'one': he wears it one way only.
const HIS = { 'bubble-boucle': true, 'quilt-puffer': true, 'bubble-navy': true, 'gloss-puffer': true, 'stripe-puffer': true, 'braid-jacket': true, 'teddy-crop': 'one', 'zip-vest': true, 'vinyl-coat': true, 'ombre-coat': true, 'hooded-cape': true, 'lace-duster': 'one', 'rib-hoodie': true, 'slash-sweater': true }
/** A look keeps this in `over`, which a piece that opens has no other use for. */
export const wornOpen = (it, look) => !!it.opens && !!look.over !== !!it.over
// Cut from a painted picture, which has its own light: the added light stays low.
const P = { painted: true }
// House of Nova: painted too, and sold in a few set colors, so that the design
// stays itself. Each is a name, a color and a shade; the first is the original.
const WAYS = {
  Cream: ['Camel', 9], Ecru: ['mix:62,0.034,0.875', 50], White: ['Grey', 1], Black: ['mix:0.4,0.006,0.306', 50], Grey: ['mix:350.5,0.017,0.551', 50], Navy: ['mix:278.5,0.025,0.313', 50],
  Bark: ['mix:39.3,0.030,0.465', 50], Camel: ['mix:59.8,0.110,0.779', 50], Honey: ['mix:70.2,0.123,0.768', 50], Burgundy: ['mix:15.7,0.128,0.432', 50], Ruby: ['mix:18.9,0.174,0.487', 50], Red: ['mix:26.9,0.219,0.551', 50],
}
const nova = (id, name, fabric, ways, flags = {}) => {
  const list = ways.split(' ').map((w) => [w, ...WAYS[w]])
  return item(id, name, [fabric], list[0][1], list[0][2], { painted: true, house: HOUSE.id, ways: list, ...flags })
}

const FINISH = {
  Gold: ['Gold', 46], Silver: ['Grey', 28], Rosegold: ['mix:38,0.075,0.72', 42], Black: ['Grey', 90], Amber: ['Amber', 46], Red: ['Red', 52], Emerald: ['Emerald', 58],
  Cobalt: ['Cobalt', 58], Tortoise: ['Cocoa', 78], Ivory: ['Sand', 8], Honey: ['mix:70.2,0.123,0.768', 50],
}
const pair = (id, name, fabric, ears, ways) => {
  const list = ways.split(' ').map((w) => [w === 'Rosegold' ? 'Rose gold' : w, ...FINISH[w]])
  return item(id, name, [fabric], list[0][1], list[0][2], { asPainted: true, ears, ways: list })
}

// A house is who made a piece; designer is how special it is. The looks of a house
// come in drops, each with a challenge that earns its hero look (challenges.js).
export const HOUSE = {
  id: 'nova', name: 'House of Nova', line: 'Knitwear, volume and one clear idea in every look.',
  drops: [
    { id: 'volume', name: 'Volume', line: 'Rounded sleeves and quilted shapes. Keep the rest long and simple.' },
    { id: 'texture', name: 'Texture', line: 'Cables, ribs, crochet and open stitches, worn tone on tone.' },
    { id: 'showpiece', name: 'Showpieces', line: 'One strong piece that needs no help.' },
  ],
}

export const CLOSET = [
  { name: 'Tops', groups: [
    { name: 'Statement', slot: 'top', items: [
      nova('crochet-crop', 'Crochet-yoke crop top', 'cotton', 'Black Burgundy Navy', { ...D, midriff: true }),
      nova('knit-bandeau', 'Knit bandeau', 'knit', 'Cream Black Camel', { midriff: true }),
      item('corset-top', 'Corset top', ['silk', 'leather', 'denim', 'cotton'], 'Magenta', 58, { ...D, bare: true }),
      item('drape-top', 'One-shoulder drape', ['silk', 'knit', 'linen'], 'Violet', 52, { ...T, bare: true }),
    ] },
    { name: 'Tees', slot: 'top', items: [
      item('boxy-tee', 'Boxy tee', CLOTH, 'Grey', 4, T),
      item('baby-tee', 'Baby tee', CLOTH, 'Rose', 28, T),
    ] },
    { name: 'Shirts', slot: 'top', items: [
      item('button-shirt', 'Button shirt', CLOTH, 'Sky', 22, { ...D, ...T }),
      item('wrap-blouse', 'Wrap blouse', ['silk', 'linen', 'cotton'], 'Emerald', 70, { ...T, print: 'dots' }),
    ] },
    { name: 'Knits', slot: 'top', items: [
      nova('rib-hoodie', 'Oversized rib hoodie', 'knit', 'Cream Honey Black', { ...T, over: true }),
      nova('slash-sweater', 'Slashed sweater', 'knit', 'Honey Cream Camel', { ...T, over: true, bare: true }),
      item('crew-sweater', 'Crew sweater', WARM, 'Tomato', 48, T),
      item('turtleneck', 'Turtleneck', WARM, 'Grey', 88, T),
    ] },
    // Over a shirt or a dress, or on its own as a top.
    { name: 'Vests', slot: 'vest', items: [
      nova('zip-vest', 'Zip knit vest', 'knit', 'Cream Camel Black', { over: true, bare: true, ...O }),
    ] },
    { name: 'Tanks', slot: 'top', items: [
      item('ribbed-tank', 'Ribbed tank', ['cotton', 'knit', 'silk'], 'Stone', 12, T),
      item('silk-cami', 'Silk cami', ['silk', 'cotton', 'linen'], 'Mustard', 40, { ...T, bare: true }),
    ] },
  ] },
  { name: 'Bottoms', groups: [
    { name: 'Jeans', slot: 'bottom', items: [
      item('straight-jeans', 'Straight jeans', ['denim', 'cotton', 'leather'], 'Slate', 58, D),
      item('wide-jeans', 'Wide jeans', ['denim', 'cotton', 'leather'], 'Slate', 32, D),
    ] },
    { name: 'Trousers', slot: 'bottom', items: [
      nova('pleat-trousers', 'Pooled pleat trousers', 'wool', 'Black Grey Cream'),
      nova('crease-trousers', 'Crease trousers', 'wool', 'Cream White Black'),
      item('wrap-trousers', 'Wrap-front trousers', ['wool', 'linen', 'silk', 'cotton'], 'Camel', 30, P),
      item('column-trousers', 'Column trousers', ['wool', 'silk', 'linen', 'cotton'], 'Camel', 6, P),
      item('pleated-trousers', 'Pleated trousers', ['wool', 'linen', 'cotton', 'silk'], 'Camel', 45),
      item('slim-pants', 'Slim pants', ['cotton', 'wool', 'leather', 'silk'], 'Pink', 40, { print: 'leopard' }),
      item('cargo-pants', 'Satin cargos', ['silk', 'cotton', 'leather'], 'Sage', 48, D),
    ] },
    { name: 'Skirts', slot: 'bottom', items: [
      nova('mermaid-skirt', 'Braided mermaid skirt', 'wool', 'Ruby Cream Black', D),
      nova('abstract-skirt', 'Abstract wrap skirt', 'silk', 'Cream Camel Honey'),
      nova('lace-skirt', 'Open-knit slit skirt', 'knit', 'Cream Camel Black'),
      item('mini-skirt', 'Mini skirt', ['denim', 'leather', 'wool', 'cotton'], 'Red', 55),
      item('pleated-midi', 'Pleated midi', ['silk', 'wool', 'cotton'], 'Leaf', 66),
      item('slip-skirt', 'Slip skirt', ['silk', 'linen', 'cotton'], 'Sand', 26),
      item('bubble-skirt', 'Bubble skirt', ['silk', 'cotton', 'denim'], 'Orange', 46),
    ] },
    { name: 'Shorts', slot: 'bottom', items: [
      item('tailored-shorts', 'Tailored shorts', ['linen', 'cotton', 'denim', 'leather'], 'Olive', 56),
    ] },
  ] },
  { name: 'Dresses', groups: [
    { name: 'Mini', slot: 'dress', items: [
      nova('cocoon-dress', 'Cocoon knit dress', 'knit', 'Black Burgundy Cream', { ...B, bare: true }),
      item('knit-cape-dress', 'Cape-sleeve knit', ['knit', 'wool', 'silk'], 'Camel', 6, { ...B, ...P }),
      item('shift-mini', 'Shift mini', CLOTH, 'Amber', 44),
      item('skater-dress', 'Skater dress', CLOTH, 'Pink', 46, { print: 'floral' }),
      item('balloon-mini', 'Bow balloon mini', ['silk', 'cotton', 'leather'], 'Cobalt', 52, { bare: true }),
    ] },
    { name: 'Midi', slot: 'dress', items: [
      nova('pompom-dress', 'Pompom knit dress', 'knit', 'Cream Camel Black'),
      item('draped-gown', 'Draped cobalt dress', ['silk', 'cotton', 'leather'], 'Cobalt', 70, { ...D, ...P, bare: true }),
      item('slip-midi', 'Slip midi', ['silk', 'linen', 'cotton'], 'Violet', 34, { bare: true }),
      item('shirt-dress', 'Shirt dress', CLOTH, 'Azure', 60, D),
    ] },
    { name: 'Maxi', slot: 'dress', items: [
      item('goddess-gown', 'One-shoulder cape gown', ['silk', 'knit', 'cotton'], 'Grey', 90, { ...D, ...B, ...P, bare: true }),
      item('column-maxi', 'Column maxi', ['silk', 'wool', 'cotton'], 'Red', 64, { bare: true }),
      item('tiered-maxi', 'Tiered maxi', ['cotton', 'linen', 'silk'], 'Yellow', 36),
      item('slit-gown', 'High-slit gown', ['silk', 'knit', 'metal'], 'Emerald', 62, { ...D, bare: true }),
    ] },
  ] },
  { name: 'Outerwear', groups: [
    { name: 'Jackets', slot: 'outer', items: [
      nova('bubble-boucle', 'Bubble-sleeve bouclé', 'wool', 'Ecru Camel Black', O),
      nova('quilt-puffer', 'Quilted knit puffer', 'cotton', 'Ecru White Camel', O),
      nova('bubble-navy', 'Bubble-sleeve jacket', 'wool', 'Navy Black Burgundy', O),
      nova('gloss-puffer', 'Gloss puffer', 'silk', 'Ruby Black Navy', O),
      nova('stripe-puffer', 'Ribbed-band puffer', 'cotton', 'Bark Black Burgundy', O),
      nova('braid-jacket', 'Braided jacket', 'wool', 'Ruby Cream Black', O),
      item('puffer-vest', 'Hooded puffer vest', ['cotton', 'silk', 'leather'], 'Camel', 8, { ...D, ...B, ...P, arms: true }),
      item('rib-capelet', 'Ribbed capelet', ['knit', 'wool', 'leather'], 'Cocoa', 70, { ...D, ...B, ...P, arms: true }),
      item('teddy-crop', 'Cropped teddy jacket', ['wool', 'cotton'], 'Grey', 6, { ...B, ...P }),
      item('crop-jacket', 'Crop jacket', ['denim', 'leather', 'cotton'], 'Slate', 46, { ...D, ...B }),
      item('bomber', 'Bomber', ['silk', 'cotton', 'leather'], 'Olive', 70, { ...D, ...B }),
      item('faux-fur', 'Faux fur jacket', ['wool', 'knit'], 'Pink', 34, B),
    ] },
    { name: 'Blazers', slot: 'outer', items: [
      item('two-tone-blazer', 'Two-tone tail blazer', ['wool', 'silk', 'cotton'], 'Stone', 92, { ...D, ...B, ...P }),
      item('blazer', 'Blazer', COAT, 'Cocoa', 58, { ...D, ...B }),
      item('power-blazer', 'Power blazer', COAT, 'Red', 56, { ...D, ...B }),
    ] },
    { name: 'Coats', slot: 'outer', items: [
      nova('ombre-coat', 'Ombré train coat', 'wool', 'Red Camel Cream', { ...B, ...O }),
      nova('hooded-cape', 'Hooded knit cape', 'wool', 'Cream Camel Black', { ...B, ...O }),
      nova('vinyl-coat', 'Piped vinyl coat', 'leather', 'Black Burgundy Navy', { ...D, ...B, ...O }),
      nova('lace-duster', 'Open-knit duster', 'knit', 'Cream Camel Black', { ...B, ...O, opens: ['Off shoulders', 'On shoulders'], arms: true }),
      nova('braid-poncho', 'Braided poncho', 'wool', 'Camel Cream Burgundy', B),
      item('quilted-coat', 'Quilted gown coat', ['silk', 'leather', 'cotton'], 'Blush', 82, { ...D, ...B, ...P }),
      item('cape-trench', 'Cape trench', ['cotton', 'wool', 'leather'], 'Camel', 32, { ...D, ...B, ...P }),
      item('trench', 'Trench coat', ['cotton', 'leather', 'wool'], 'Sand', 44, { ...D, ...B }),
      item('wool-coat', 'Wool coat', COAT, 'Amber', 50, { ...B, print: 'leopard' }),
      item('duster', 'Long duster', ['linen', 'silk', 'cotton'], 'Gold', 44, B),
      item('cape', 'Cape', ['wool', 'silk', 'leather'], 'Camel', 50, { ...D, ...B }),
    ] },
    { name: 'Cardigans', slot: 'outer', items: [
      item('cardigan', 'Cardigan', WARM, 'Mauve', 40, { ...D, ...B }),
    ] },
  ] },
  { name: 'Shoes', groups: [
    { name: 'Sneakers', slot: 'shoes', items: [
      item('low-sneakers', 'Low sneakers', SHOE, 'Red', 50, D),
      item('chunky-sneakers', 'Chunky sneakers', SHOE, 'Stone', 14, D),
    ] },
    { name: 'Flats', slot: 'shoes', items: [
      item('ballet-flats', 'Ballet flats', ['silk', 'leather', 'cotton'], 'Rose', 34),
      item('loafers', 'Loafers', SHOE, 'Cocoa', 76, D),
    ] },
    { name: 'Heels', slot: 'shoes', items: [
      item('swirl-pumps', 'Swirl-heel pumps', ['leather', 'silk', 'denim'], 'mix:14.9,0.060,0.356', 50, { ...D, ...P, cut: true, turn: [0.12, 1] }),
      item('fold-slingbacks', 'Folded slingbacks', ['leather', 'silk', 'denim'], 'mix:70.6,0.019,0.876', 50, { ...D, ...P, cut: true, turn: [0.2, 1.05] }),
      item('tie-sandals', 'Ankle-tie sandals', ['leather', 'silk', 'denim'], 'mix:32.5,0.004,0.363', 50, { ...D, ...P, cut: true, turn: [0.34, 1.1] }),
      item('pillow-mules', 'Pillow mules', ['leather', 'silk', 'denim'], 'mix:42.7,0.041,0.475', 50, { ...D, ...P, cut: true, turn: [0.32, 1.08] }),
      item('pointed-heels', 'Pointed heels', SHOE, 'Magenta', 52),
      item('strappy-heels', 'Strappy heels', SHOE, 'Gold', 48),
      item('platform-heels', 'Platform heels', SHOE, 'Violet', 54, D),
      item('slingback-heels', 'Slingback heels', SHOE, 'Emerald', 56, D),
      item('lace-up-heels', 'Lace-up heels', SHOE, 'Red', 56),
      item('ball-heels', 'Gold ball mules', SHOE, 'Grey', 88, D),
    ] },
    { name: 'Boots', slot: 'shoes', items: [
      item('swirl-knit-boots', 'Twist-knit boots', ['knit', 'leather', 'silk'], 'mix:73.8,0.024,0.855', 50, { ...D, ...P, cut: true }),
      item('fold-boots', 'Folded tall boots', ['leather', 'silk', 'denim'], 'mix:12.1,0.003,0.348', 50, { ...D, ...P, cut: true }),
      item('arch-boots', 'Arch-sole boots', ['knit', 'leather', 'cotton'], 'mix:9.0,0.002,0.295', 50, { ...P, cut: true }),
      item('riding-boots', 'Piped riding boots', ['wool', 'leather', 'denim'], 'mix:65.2,0.047,0.708', 50, { ...D, ...P, cut: true }),
      item('spiral-thigh-boots', 'Spiral thigh boots', ['leather', 'silk', 'denim'], 'mix:14.7,0.060,0.360', 50, { ...D, ...P, cut: true }),
      item('knit-boots', 'Cable-knit boots', ['knit', 'leather', 'silk'], 'Camel', 6, { ...D, ...P }),
      item('wrap-boots', 'Wrapped tall boots', SHOE, 'Grey', 90, { ...D, ...P }),
      item('ankle-boots', 'Ankle boots', SHOE, 'Grey', 90, D),
      item('knee-boots', 'Knee boots', SHOE, 'Camel', 66, D),
      item('thigh-boots', 'Thigh-high boots', ['leather', 'silk', 'denim'], 'Grey', 92),
    ] },
  ] },
  { name: 'Accessories', groups: [
    { name: 'Handbags', slot: 'bag', items: [
      nova('box-bag', 'Boxy top-handle bag', 'leather', 'Burgundy Black Camel'),
      item('pyramid-bag', 'Pyramid bag', ['leather', 'silk', 'denim'], 'Blush', 82, { ...D, ...P }),
      item('envelope-clutch', 'Envelope clutch', ['leather', 'silk'], 'Cocoa', 72, { ...D, ...P }),
      item('satchel', 'Lock satchel', ['leather', 'silk', 'denim'], 'Cocoa', 72, { ...D, ...P }),
      item('mini-bag', 'Slim mini tote', ['leather', 'silk', 'denim'], 'Grey', 88, { ...D, ...P }),
      item('pouch-bag', 'Draped pouch', ['leather', 'silk'], 'Grey', 90, { ...D, ...P }),
      item('facet-bag', 'Faceted bag', ['leather', 'silk'], 'Grey', 90, { ...D, ...P }),
      item('flap-bag', 'Envelope-flap bag', ['leather', 'cotton', 'denim'], 'Camel', 31, { ...D, ...P }),
      item('top-handle-bag', 'Top-handle bag', ['leather', 'silk', 'denim'], 'Tomato', 58, D),
      item('chain-bag', 'Quilted chain bag', ['leather', 'silk', 'denim'], 'Grey', 90, D),
      item('crescent-bag', 'Crescent bag', ['leather', 'silk', 'knit'], 'Violet', 44, D),
      item('box-clutch', 'Box clutch', ['metal', 'silk', 'leather'], 'Teal', 56, D),
      item('bucket-bag', 'Bucket bag', ['leather', 'cotton', 'denim'], 'Mustard', 52, D),
      item('shoulder-bag', 'Shoulder bag', ['leather', 'denim', 'silk'], 'Emerald', 62, D),
      item('canvas-tote', 'Canvas tote', ['cotton', 'leather', 'denim'], 'Sand', 18),
    ] },
    // Cut from the portraits. The first color is as painted. ears: where each one of
    // the pair hangs in its own picture.
    { name: 'Earrings', slot: 'earrings', items: [
      pair('gold-hoops', 'Triple hoops', 'metal', [[400, 316], [556, 350]], 'Gold Silver Rosegold Black'),
      pair('amber-drops', 'Amber drops', 'enamel', [[423, 332], [568, 350]], 'Amber Red Emerald Cobalt'),
      pair('carved-drops', 'Carved drops', 'metal', [[431, 347], [557, 345]], 'Gold Silver Rosegold Black'),
      pair('tortoise-hoops', 'Tortoise hoops', 'enamel', [[421, 342], [590, 342]], 'Tortoise Black Ivory Honey'),
    ] },
    { name: 'Necklaces', slot: 'necklace', items: [
      item('chunky-chain', 'Chunky chain', METAL, 'Gold', 46),
      item('layered-chains', 'Layered chains', METAL, 'Gold', 40),
      item('crystal-choker', 'Crystal choker', METAL, 'Sky', 30),
      item('bib-necklace', 'Statement collar', ['enamel', 'metal'], 'Turquoise', 48),
      item('pearl-necklace', 'Pearls', ['enamel', 'metal'], 'Sand', 6),
      item('pendant', 'Pendant', METAL, 'Teal', 50),
    ] },
    { name: 'Bracelets', slot: 'bracelet', items: [
      item('bangle-stack', 'Stacked bangles', METAL, 'Gold', 46, P),
      item('sculpted-cuff', 'Sculpted cuff', METAL, 'Grey', 28, P),
    ] },
    { name: 'Hats', slot: 'hat', items: [
      nova('sun-hat', 'Sweeping sun hat', 'linen', 'Cream Camel Black'),
      item('wide-brim-hat', 'Wide-brim hat', ['wool', 'linen', 'leather'], 'Camel', 40, D),
      item('head-wrap', 'Head wrap', ['cotton', 'silk', 'linen'], 'Grey', 2),
      item('beret', 'Beret', ['wool', 'leather', 'cotton'], 'Tomato', 58),
      item('bucket-hat', 'Bucket hat', ['cotton', 'denim', 'leather'], 'Lime', 40),
      item('ball-cap', 'Ball cap', ['cotton', 'denim', 'leather'], 'Blue', 60),
    ] },
    { name: 'Eyewear', slot: 'glasses', items: [
      nova('visor-shades', 'Visor shades', 'enamel', 'Burgundy Black White', D),
      item('shield-shades', 'Shield shades', ['enamel', 'metal'], 'Grey', 40, D),
      item('round-glasses', 'Round glasses', METAL, 'Gold', 46, D),
      item('cat-sunglasses', 'Cat-eye shades', ['enamel', 'metal'], 'Red', 58, D),
    ] },
    { name: 'Gloves', slot: 'gloves', items: [
      item('opera-gloves', 'Opera gloves', ['silk', 'leather', 'knit'], 'Grey', 90),
    ] },
    { name: 'Belts', slot: 'belt', items: [
      item('corset-belt', 'Corset belt', ['leather', 'silk', 'denim'], 'Grey', 88, D),
      item('chain-belt', 'Chain belt', METAL, 'Gold', 46),
      item('slim-belt', 'Slim belt', ['leather', 'cotton', 'silk'], 'Cocoa', 74, D),
    ] },
    { name: 'Scarves', slot: 'scarf', items: [
      item('neck-scarf', 'Neck scarf', ['silk', 'wool', 'cotton'], 'Orange', 48),
    ] },
    { name: 'Legwear', slot: 'legwear', items: [
      item('fishnets', 'Fishnets', ['opaque', 'knit'], 'Grey', 90),
      item('tights', 'Tights', ['opaque', 'sheer', 'knit'], 'Grey', 88, { print: 'dots' }),
    ] },
  ] },
]

// Pieces that everyone can wear stand in both departments.
function shared(...ids) {
  const all = CLOSET.flatMap((c) => c.groups.flatMap((g) => g.items))
  return ids.map((id) => Object.assign(all.find((it) => it.id === id), { for: 'all', ...(HIS[id] && { his: HIS[id] }) }))
}

// The men's department. Everything here is cut from painted outfits.
// whole: a second drawing, <id>.pair.png, for the store and the closet, where all of it
// shows. held: a bag that he carries by its handles.
// cut: <id>.cut.png is where his body would show beside the piece. skin: the bare
// skin between the straps, in greys, for his own skin color. star: a designer piece.
const man = (id, name, fabrics, color, flags = {}) => item(id, name, fabrics, color, 50, { painted: true, for: 'him', ...flags })
const CUT = { cut: true }
const STAR = { star: true }
// A hat drawn for a head that looks to the left. It turns round for the others.
const LEFT = { left: true }
const OVER = { over: true }
export const CLOSET_MEN = [
  { name: 'Tops', groups: [
    { name: 'Tees', slot: 'top', items: [
      man('crew-tee', 'Fitted crew tee', ['cotton', 'linen', 'knit'], 'mix:80.2,0.027,0.935', { ...CUT, ...T, ...OVER }),
      man('boxy-crew', 'Oversized tee', ['cotton', 'linen', 'knit'], 'mix:314.7,0.006,0.340', { ...CUT, ...OVER }),
    ] },
    { name: 'Shirts', slot: 'top', items: [
      man('rolled-shirt', 'Rolled-sleeve shirt', ['cotton', 'linen', 'silk', 'denim'], 'mix:32.5,0.010,0.913', { ...CUT, ...B, bare: true }),
      man('camp-shirt', 'Camp shirt', ['linen', 'cotton', 'silk'], 'mix:39.6,0.121,0.562', { ...CUT, ...B, ...D, ...OVER, bare: true }),
      man('leaf-shirt', 'Leaf-print shirt', ['silk', 'linen', 'cotton'], 'mix:203.5,0.026,0.396', { ...CUT, ...B, ...STAR, bare: true }),
    ] },
    { name: 'Knits', slot: 'top', items: [
      man('knit-polo', 'Knit polo', ['knit', 'cotton'], 'mix:76.6,0.037,0.920', { ...CUT, ...B, ...T, ...OVER, bare: true }),
      man('roll-neck', 'Ribbed roll neck', ['knit', 'wool', 'cotton'], 'mix:18.7,0.063,0.295', { ...CUT, ...B, ...T, ...OVER }),
      ...shared('rib-hoodie', 'slash-sweater'),
      man('track-top', 'Ribbed track top', ['knit', 'cotton'], 'mix:18.5,0.061,0.293', { ...CUT, ...B, ...D, ...OVER }),
    ] },
    { name: 'Vests', slot: 'vest', items: shared('zip-vest') },
  ] },
  { name: 'Trousers', groups: [
    { name: 'Jeans', slot: 'bottom', items: [
      man('indigo-jeans', 'Indigo jeans', ['denim', 'cotton'], 'mix:276.3,0.019,0.283', { ...CUT, ...D }),
      man('washed-jeans', 'Washed jeans', ['denim', 'cotton'], 'mix:17.4,0.004,0.320', { ...CUT, ...D }),
      man('damask-jeans', 'Damask jeans', ['denim', 'silk'], 'mix:9.5,0.022,0.307', { ...CUT, ...STAR }),
    ] },
    { name: 'Smart', slot: 'bottom', items: [
      man('crease-chinos', 'Crease chinos', ['cotton', 'linen', 'wool'], 'mix:69.5,0.057,0.756', CUT),
      man('flannel-trousers', 'Flannel trousers', ['wool', 'cotton'], 'mix:325.6,0.002,0.307', CUT),
      man('wide-pleats', 'Wide pleat trousers', ['wool', 'linen', 'cotton'], 'mix:77.1,0.035,0.917', CUT),
      man('pleated-navy', 'Straight pleat trousers', ['wool', 'cotton', 'linen'], 'mix:280.1,0.017,0.255', CUT),
      man('pleated-brown', 'High-rise pleats', ['wool', 'linen', 'cotton'], 'mix:51.4,0.060,0.347', CUT),
      man('tapered-trousers', 'Tapered trousers', ['wool', 'cotton'], 'mix:17.3,0.003,0.291', CUT),
    ] },
    { name: 'Cargo', slot: 'bottom', items: [
      man('field-cargos', 'Field cargos', ['cotton', 'denim', 'leather'], 'mix:97.8,0.038,0.422', CUT),
      man('work-trousers', 'Workwear trousers', ['cotton', 'denim'], 'mix:71.4,0.036,0.892', CUT),
    ] },
    { name: 'Shorts', slot: 'bottom', items: [
      man('chino-shorts', 'Chino shorts', ['cotton', 'linen'], 'mix:276.2,0.029,0.293', CUT),
      man('pleated-shorts', 'Pleated shorts', ['linen', 'cotton', 'wool'], 'mix:72.8,0.027,0.929', CUT),
    ] },
  ] },
  { name: 'Suits', groups: [
    { name: 'Suit jackets', slot: 'outer', suit: true, items: [
      man('peak-blazer', 'Peak-lapel jacket', ['wool', 'cotton', 'linen', 'silk'], 'mix:13.2,0.066,0.300', { ...CUT, ...B }),
      man('double-blazer', 'Double-breasted jacket', ['wool', 'linen', 'silk'], 'mix:43.2,0.008,0.361', { ...CUT, ...B }),
      man('zip-jacket', 'Asymmetric zip jacket', ['wool', 'cotton'], 'mix:278.6,0.030,0.262', { ...CUT, ...B, ...D, ...STAR }),
    ] },
    { name: 'Suit trousers', slot: 'bottom', suit: true, items: [
      man('slim-trousers', 'Slim suit trousers', ['wool', 'cotton', 'linen', 'silk'], 'mix:17.2,0.001,0.294', CUT),
      man('double-trousers', 'Straight suit trousers', ['wool', 'linen', 'silk'], 'mix:56.2,0.006,0.327', CUT),
      man('zip-suit-trousers', 'Zip-suit trousers', ['wool', 'cotton'], 'mix:274.4,0.025,0.259', { ...CUT, ...STAR }),
    ] },
  ] },
  { name: 'Outerwear', groups: [
    { name: 'Jackets', slot: 'outer', items: [
      man('suede-trucker', 'Suede trucker', ['leather', 'cotton', 'denim'], 'mix:43.6,0.058,0.330', { ...CUT, ...B, ...D }),
      man('chore-jacket', 'Stitched denim jacket', ['denim', 'cotton'], 'mix:265.6,0.024,0.333', { ...CUT, ...B, ...D }),
      man('racing-bomber', 'Ribbed leather bomber', ['leather', 'silk'], 'mix:146.7,0.031,0.361', { ...CUT, ...B, ...D, ...STAR }),
      man('biker-jacket', 'Biker jacket', ['leather'], 'mix:53.2,0.009,0.329', { ...CUT, ...B, ...D, ...STAR }),
      man('cloud-puffer', 'Cloud puffer', ['knit', 'cotton'], 'mix:72.2,0.031,0.911', { ...CUT, ...B, ...D, ...STAR }),
      ...shared('bubble-boucle', 'quilt-puffer', 'bubble-navy', 'gloss-puffer', 'stripe-puffer', 'braid-jacket', 'teddy-crop'),
    ] },
    { name: 'Coats', slot: 'outer', items: shared('ombre-coat', 'hooded-cape', 'vinyl-coat', 'lace-duster') },
    { name: 'Overshirts', slot: 'outer', items: [
      man('swirl-shirt', 'Swirl silk shirt', ['silk', 'cotton'], 'mix:272.6,0.072,0.402', { ...CUT, ...B, ...STAR }),
    ] },
  ] },
  { name: 'Shoes', groups: [
    { name: 'Sneakers', slot: 'shoes', items: [
      man('court-sneakers', 'Court sneakers', ['leather', 'cotton'], 'mix:81.8,0.031,0.929', CUT),
      man('low-tops', 'Low tops', ['leather', 'cotton'], 'mix:67.6,0.007,0.303', { ...CUT, ...D }),
      man('retro-sneakers', 'Retro sneakers', ['leather', 'cotton'], 'mix:137.9,0.031,0.367', { ...CUT, ...D }),
      man('trail-runners', 'Trail runners', ['cotton', 'leather'], 'mix:56.2,0.006,0.304', { ...CUT, ...D }),
      man('suede-sneakers', 'Suede sneakers', ['leather', 'cotton'], 'mix:68.0,0.130,0.679', { ...CUT, ...D }),
      man('stripe-sneakers', 'Striped sneakers', ['leather', 'cotton'], 'mix:47.1,0.053,0.356', { ...CUT, ...D }),
    ] },
    { name: 'Smart', slot: 'shoes', items: [
      man('penny-loafers', 'Penny loafers', ['leather', 'cotton'], 'mix:44.2,0.034,0.346', CUT),
      man('bit-loafers', 'Horsebit loafers', ['leather', 'cotton'], 'mix:41.1,0.030,0.337', { ...CUT, ...D }),
      man('derby-shoes', 'Derby shoes', ['leather'], 'mix:48.6,0.003,0.362', CUT),
    ] },
    { name: 'Boots', slot: 'shoes', items: [
      man('chelsea-boots', 'Chelsea boots', ['leather'], 'mix:325.7,0.004,0.363', CUT),
      man('lug-boots', 'Lug-sole boots', ['leather'], 'mix:39.4,0.005,0.359', CUT),
    ] },
    { name: 'Sandals', slot: 'shoes', items: [
      man('slide-sandals', 'Two-strap sandals', ['leather'], 'mix:47.6,0.058,0.367', { ...CUT, skin: true }),
      man('fisherman-sandals', 'Fisherman sandals', ['leather'], 'mix:42.8,0.032,0.345', { ...CUT, skin: true }),
    ] },
  ] },
  { name: 'Accessories', groups: [
    { name: 'Bags', slot: 'bag', items: [
      man('sling-bag', 'Sling bag', ['leather', 'cotton'], 'mix:48.6,0.003,0.287', D),
      man('crossbody-bag', 'Leather crossbody', ['leather', 'cotton'], 'mix:286.3,0.002,0.281', { ...D, whole: true }),
      man('leather-briefcase', 'Leather briefcase', ['leather', 'cotton'], 'mix:41.2,0.097,0.424', { ...D, held: true }),
      man('quilted-duffel', 'Quilted duffel', ['cotton', 'leather', 'silk'], 'mix:8.9,0.062,0.299', { ...D, held: true }),
    ] },
    { name: 'Jewelry', slot: 'necklace', items: [
      man('box-chain', 'Box chain', METAL, 'mix:84.6,0.012,0.932'),
      man('curb-chain', 'Curb chain', METAL, 'mix:67.7,0.011,0.764'),
      man('facet-pendant', 'Faceted pendant', METAL, 'mix:80.3,0.090,0.760'),
    ] },
    { name: 'Wrist', slot: 'bracelet', items: [
      man('steel-watch', 'Steel watch', METAL, 'mix:81.8,0.011,0.834'),
      man('dial-watch', 'Black-dial watch', METAL, 'mix:73.7,0.008,0.746', { ...D, whole: true }),
      man('cord-bracelet', 'Cord bracelet', ['cotton', 'leather'], 'mix:72.1,0.032,0.822'),
    ] },
    // The same hats and glasses as in the women's department.
    { name: 'Hats', slot: 'hat', items: [
      man('stitch-cap', 'Stitched cap', ['cotton', 'leather', 'wool'], 'mix:17.5,0.006,0.297', LEFT),
      man('rib-beanie', 'Ribbed beanie', ['knit', 'wool'], 'mix:74.7,0.027,0.888', LEFT),
      man('newsboy-cap', 'Newsboy cap', ['wool', 'cotton', 'linen'], 'mix:12.3,0.068,0.294', LEFT),
      man('felt-fedora', 'Felt fedora', ['wool', 'cotton'], 'mix:345.4,0.003,0.296', { ...LEFT, ...D }),
      ...shared('ball-cap', 'bucket-hat', 'beret', 'wide-brim-hat'),
    ] },
    { name: 'Eyewear', slot: 'glasses', items: shared('round-glasses', 'shield-shades') },
    { name: 'Belts', slot: 'belt', items: [
      man('dress-belt', 'Dress belt', ['leather'], 'mix:41.5,0.027,0.282', D),
      man('square-belt', 'Square-buckle belt', ['leather'], 'mix:89.9,0.000,0.305', { ...D, whole: true }),
      man('brass-belt', 'Brass-buckle belt', ['leather'], 'mix:32.2,0.030,0.306', { ...D, whole: true }),
    ] },
  ] },
]

export const ITEMS = new Map()
for (const cat of [...CLOSET, ...CLOSET_MEN])
  for (const group of cat.groups)
    for (const it of group.items) ITEMS.set(it.id, Object.assign(it, { slot: group.slot, group: group.name, suit: !!group.suit, printable: !it.fabrics.includes('enamel') && !it.ways }))

// The designer looks, put on with one tap. Each opens at a level (designer.js),
// together with its painted pieces; the rest of its pieces are basic. The first
// piece leads. A piece is its id, or has a color, shade and fabric of its own.
// drop: a House of Nova look. A look with level null is earned with the drop's challenge.
const look = (level, id, name, pieces, drop = null) => {
  const all = pieces.map((p) => [p].flat())
  return {
    id, name, level, drop, house: drop && HOUSE.id, him: all.some(([p]) => ITEMS.get(p).for === 'him'), pieces: all.map(([p]) => p).filter((p) => (ITEMS.get(p).for === 'him' ? ITEMS.get(p).star : ITEMS.get(p).painted)), worn: Object.fromEntries(all.map(([p]) => [ITEMS.get(p).slot, p])), lead: all[0][0],
    looks: Object.fromEntries(all.map(([p, color = ITEMS.get(p).color, shade = ITEMS.get(p).shade, fabric = ITEMS.get(p).fabrics[0]]) => [p, { color, shade, fabric, print: 'plain', over: !!ITEMS.get(p).over }])),
  }
}
export const OUTFITS = [
  look(1, 'autumn-layers', 'Autumn layers', ['rib-capelet', ['turtleneck', 'Camel', 6], 'wrap-trousers', 'satchel', ['ankle-boots', 'Cocoa', 80]]),
  look(1, 'city-puffer', 'City puffer', ['puffer-vest', ['turtleneck', 'Grey', 100], ['mini-skirt', 'Grey', 100, 'wool'], 'wrap-boots', 'mini-bag']),
  look(1, 'desert-trench', 'Desert trench', ['cape-trench', ['ribbed-tank', 'Cocoa', 80, 'knit'], 'column-trousers', 'flap-bag', ['strappy-heels', 'Gold', 48]]),
  look(2, 'power-tails', 'Power tails', ['two-tone-blazer', ['ribbed-tank', 'Grey', 100], ['slim-pants', 'Camel', 6], 'pouch-bag', ['ankle-boots', 'Cocoa', 84]]),
  look(3, 'winter-white', 'Winter white', ['knit-cape-dress', 'knit-boots', ['sculpted-cuff', 'Gold', 46]]),
  look(4, 'cobalt-hour', 'Cobalt hour', ['draped-gown', 'facet-bag', ['strappy-heels', 'Grey', 98], ['sculpted-cuff', 'Gold', 46]]),
  look(5, 'grand-entrance', 'Grand entrance', ['quilted-coat', ['column-trousers', 'Grey', 90], 'pyramid-bag', 'ankle-boots']),
  look(6, 'gala-goddess', 'Gala goddess', ['goddess-gown', 'envelope-clutch', ['strappy-heels', 'Gold', 48, 'leather'], ['sculpted-cuff', 'Gold', 46]]),

  look(1, 'cloud-boucle', 'Cloud bouclé', ['bubble-boucle', ['button-shirt', 'Grey', 1], ['pleat-trousers', ...WAYS.Grey], ['low-sneakers', 'Grey', 2, 'cotton']], 'volume'),
  look(2, 'cream-quilt', 'Cream quilt', ['quilt-puffer', ['ribbed-tank', 'Grey', 2], 'pleat-trousers', ['low-sneakers', 'Grey', 2, 'cotton']], 'volume'),
  look(3, 'midnight-bubble', 'Midnight bubble', ['bubble-navy', 'rib-hoodie', 'pleat-trousers', ['low-sneakers', 'Grey', 2, 'cotton']], 'volume'),
  look(5, 'striped-puffer', 'Striped puffer', ['stripe-puffer', ['ribbed-tank', 'Grey', 96], ['wide-jeans', 'Grey', 94], ['ankle-boots', 'Grey', 92]], 'volume'),
  look(null, 'red-gloss', 'Red gloss', ['gloss-puffer', ['ribbed-tank', 'Grey', 96], 'pleat-trousers', ['cat-sunglasses', 'Amber', 46], ['low-sneakers', 'Grey', 2, 'cotton']], 'volume'),
  look(2, 'soft-rib', 'Soft rib', ['rib-hoodie', 'pleat-trousers', ['low-sneakers', 'Grey', 2, 'cotton']], 'texture'),
  look(3, 'winter-column', 'Cream column', ['zip-vest', 'crease-trousers', 'visor-shades', ['ballet-flats', 'Grey', 2, 'cotton']], 'texture'),
  look(4, 'black-cocoon', 'Black cocoon', ['cocoon-dress', ['pointed-heels', 'Grey', 92]], 'texture'),
  look(4, 'honey-slash', 'Honey slash', ['slash-sweater', 'pleat-trousers', ['pendant', 'Gold', 46], ['low-sneakers', 'Grey', 2, 'cotton']], 'texture'),
  look(5, 'pompom-party', 'Pompom', ['pompom-dress', ['sculpted-cuff', 'Grey', 28], ['strappy-heels', 'Camel', 10, 'cotton']], 'texture'),
  look(6, 'grand-braid', 'Grand braid', ['braid-poncho', ['ribbed-tank', 'Grey', 2], ['crease-trousers', ...WAYS.White], ['ballet-flats', 'Grey', 2, 'cotton']], 'texture'),
  look(7, 'open-knit', 'Open knit', ['lace-duster', 'knit-bandeau', 'lace-skirt', ['strappy-heels', 'Camel', 10, 'cotton']], 'texture'),
  look(null, 'snow-cape', 'Snow cape', ['hooded-cape', ['turtleneck', 'Camel', 6], ['slim-pants', 'Grey', 96, 'wool'], ['knee-boots', 'Grey', 94], ['visor-shades', ...WAYS.Black]], 'texture'),
  look(6, 'graphic-wrap', 'Graphic wrap', ['abstract-skirt', 'crochet-crop', ['ankle-boots', 'Grey', 92]], 'showpiece'),
  look(7, 'burgundy-braid', 'Burgundy braid', ['braid-jacket', ['ribbed-tank', 'Grey', 96], 'mermaid-skirt', 'visor-shades', ['ankle-boots', 'Grey', 92]], 'showpiece'),
  look(8, 'black-vinyl', 'Black vinyl', ['vinyl-coat', ['corset-top', 'Grey', 96], ['mini-skirt', 'Grey', 96, 'leather'], ['pointed-heels', 'Grey', 2, 'cotton']], 'showpiece'),
  look(null, 'red-train', 'Red train', ['ombre-coat', ['ribbed-tank', 'Grey', 2], ['crease-trousers', ...WAYS.White], 'sun-hat', ['cat-sunglasses', 'Amber', 46], 'box-bag', ['ballet-flats', 'Grey', 2, 'cotton']], 'showpiece'),
]

// The men's designer looks, as they were painted. They open at the same levels.
OUTFITS.push(
  look(1, 'racing-green', 'Racing green', ['racing-bomber', 'crew-tee', 'flannel-trousers', 'retro-sneakers']),
  look(2, 'night-swim', 'Night swim', ['swirl-shirt', 'wide-pleats', 'penny-loafers', 'box-chain', 'cord-bracelet']),
  look(3, 'after-the-rain', 'After the rain', ['leaf-shirt', 'pleated-brown', 'bit-loafers', 'box-chain']),
  look(4, 'dark-damask', 'Dark damask', ['biker-jacket', 'damask-jeans', ['boxy-crew', 'Olive', 78], 'chelsea-boots']),
  look(5, 'soft-weather', 'Soft weather', ['cloud-puffer', ['roll-neck', 'Camel', 9], 'tapered-trousers', 'lug-boots']),
  look(6, 'off-center', 'Off center', ['zip-jacket', 'zip-suit-trousers', 'chelsea-boots']),
)

// The same House of Nova designs on him. Each opens with hers (twin), under the same name.
const his = (twin, pieces) => { const { level, name, drop } = OUTFITS.find((o) => o.id === twin); return { ...look(level, `him-${twin}`, name, pieces, drop), twin } }
OUTFITS.push(
  his('cloud-boucle', ['bubble-boucle', 'crew-tee', 'flannel-trousers', 'court-sneakers']),
  his('cream-quilt', ['quilt-puffer', ['roll-neck', 'Camel', 9], 'wide-pleats', 'court-sneakers']),
  his('midnight-bubble', ['bubble-navy', 'rib-hoodie', 'flannel-trousers', 'court-sneakers']),
  his('striped-puffer', ['stripe-puffer', ['roll-neck', 'Grey', 92], 'washed-jeans', 'lug-boots']),
  his('red-gloss', ['gloss-puffer', ['crew-tee', 'Grey', 94], 'washed-jeans', 'low-tops', 'shield-shades']),
  his('soft-rib', ['rib-hoodie', 'wide-pleats', 'court-sneakers']),
  his('winter-column', ['zip-vest', 'crew-tee', 'wide-pleats', 'court-sneakers']),
  his('honey-slash', ['slash-sweater', 'flannel-trousers', 'chelsea-boots', 'box-chain']),
  his('open-knit', ['lace-duster', 'crew-tee', 'wide-pleats', 'fisherman-sandals']),
  his('snow-cape', ['hooded-cape', ['roll-neck', 'Camel', 9], 'washed-jeans', 'lug-boots']),
  his('burgundy-braid', ['braid-jacket', ['roll-neck', 'Grey', 92], 'flannel-trousers', 'chelsea-boots']),
  his('black-vinyl', ['vinyl-coat', ['crew-tee', 'Grey', 94], 'washed-jeans', 'lug-boots']),
  his('red-train', ['ombre-coat', ['roll-neck', 'Grey', 92], 'flannel-trousers', 'chelsea-boots']),
)

export const STARTER = ['wool-coat', 'turtleneck', 'straight-jeans', 'ankle-boots']
export const EARRINGS = ['gold-hoops', 'amber-drops', 'carved-drops', 'tortoise-hoops']
export const FIRST_HATS = ['beret', 'wide-brim-hat', 'bucket-hat', 'ball-cap']
// What is in the closet on the first visit. The rest is in the store.
export const FIRST_CLOSET = [...STARTER, ...EARRINGS, 'boxy-tee', 'button-shirt', 'wrap-blouse', 'slim-pants', 'mini-skirt', 'tailored-shorts', 'skater-dress', 'slip-midi', 'crop-jacket', 'low-sneakers', 'pointed-heels', 'loafers', ...FIRST_HATS, 'shoulder-bag', 'round-glasses']

// What can hang on the closet rail, one name at a time.
// spare: also the bags that do not fit on their shelf.
export const RACKS = [
  { name: 'Tops', slots: ['top', 'vest'] },
  { name: 'Bottoms', slots: ['bottom'] },
  { name: 'Dresses', slots: ['dress'] },
  { name: 'Coats', slots: ['outer'] },
  { name: 'Hats', slots: ['hat'] },
  { name: 'Extras', slots: ['earrings', 'necklace', 'scarf', 'belt', 'bracelet', 'glasses', 'gloves', 'legwear'], spare: true },
]
// The same for the men's side. suit: only pieces of a suit, which hang together.
export const STARTER_MEN = ['crew-tee', 'indigo-jeans', 'court-sneakers', 'steel-watch']
export const NEW_MEN = ['stitch-cap', 'rib-beanie', 'newsboy-cap', 'felt-fedora', 'curb-chain', 'leather-briefcase', 'square-belt']
export const FIRST_CLOSET_MEN = [...STARTER_MEN, ...NEW_MEN, 'boxy-crew', 'rolled-shirt', 'knit-polo', 'roll-neck', 'crease-chinos', 'field-cargos', 'chino-shorts', 'peak-blazer', 'slim-trousers', 'suede-trucker', 'chore-jacket', 'penny-loafers', 'chelsea-boots', 'slide-sandals', 'sling-bag', 'box-chain', 'dress-belt']
export const RACKS_MEN = [
  { name: 'Tops', slots: ['top', 'vest'] },
  { name: 'Trousers', slots: ['bottom'] },
  { name: 'Suits', slots: ['outer', 'bottom'], suit: true },
  { name: 'Outerwear', slots: ['outer'] },
  { name: 'Hats', slots: ['hat'] },
  { name: 'Extras', slots: ['belt', 'necklace', 'bracelet', 'glasses'], spare: true },
]
