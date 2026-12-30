// The places where a challenge is played out, by challenge id. A challenge without
// one goes straight to its result. The picture is public/wardrobe/scenes/<file>,
// 941 x 1672, with an open floor in the lower half and nobody in it.
//
// far: how high up people's feet would be if they were endlessly far away: the
// smaller this difference, the smaller they are. near: where feet are up front.
// lights: [x, y, size] of everything that glimmers. party: colors of the confetti.
// lines: what is said at the end. on a card: [the lowest feet, the top of the picture].
export const PLACE = { w: 941, h: 1672 }
export const SCENES = {
  birthday: {
    file: 'rooftop.jpg', far: 740, near: 1480, back: 1010, card: [1300, 352],
    lights: [
      ...[[94, 174], [151, 199], [212, 219], [276, 234], [342, 244], [406, 251], [471, 254], [538, 253], [603, 250], [668, 243], [734, 231], [797, 216], [858, 197], [914, 174]].map(([x, y]) => [x, y, 46]),
      ...[[820, 746], [829, 747], [839, 742], [849, 748], [858, 745]].map(([x, y]) => [x, y, 26]),
    ],
    party: ['#e9c46a', '#f3e3bd', '#a31638', '#d98c9a', '#ffffff'],
    lines: {
      win: 'You walked in, and the party started.',
      close: 'The whole roof was looking at both of you.',
      lost: 'The birthday is still yours, and so is the next look.',
      tie: 'The roof cannot choose between you.',
      group: 'Now the party can start.',
    },
  },
}
