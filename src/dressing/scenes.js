// The places where a challenge is played out, by challenge id. A challenge without
// one goes straight to its result. The picture is public/wardrobe/scenes/<file>,
// 941 x 1672, with an open floor in the lower half and nobody in it.
//
// far: how high up people's feet would be if they were endlessly far away: the
// smaller this difference, the smaller they are. near: where feet are up front.
// lights: [x, y, size] of everything that glimmers, and its color if it is not warm. party: colors of the confetti.
// hear: what the place sounds like, evening unless it says otherwise. extra: 'flash' for
// photographers, 'snow' for falling snow. spot: a light on the winner. before: said ahead of the last mark.
// lines: what is said at the end. on a card: [the lowest feet, the top of the picture].
export const PLACE = { w: 941, h: 1672 }
export const SCENES = {
  birthday: {
    file: 'rooftop.jpg', far: 740, near: 1480, card: [1300, 352],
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
  awards: {
    file: 'awards.jpg', far: 585, near: 1493, card: [1300, 307], extra: 'flash', spot: true, before: 'And the winner is…',
    lights: [[457, 492, 78], [530, 548, 56], [52, 884, 45], [852, 884, 45], [395, 705, 27], [619, 705, 27]],
    party: ['#e9c46a', '#f3e3bd', '#d4a017', '#fff6d6', '#ffffff'],
    lines: {
      win: 'The envelope opens, and it is your name.',
      close: 'Every camera wanted both of you.',
      lost: 'This one went to the rival. Hold your head high, there is always another envelope.',
      tie: 'The judges had to print two names.',
      group: 'And the winner is right here.',
    },
  },
  opening: {
    file: 'opening.jpg', far: 799, near: 1476, card: [1300, 361],
    lights: [[163, 469, 45], [372, 469, 45], [580, 469, 45], [786, 469, 45]],
    party: ['#1f3fae', '#f0a31c', '#a3202f', '#f3e3bd', '#ffffff'],
    lines: {
      win: 'They came for the paintings and remembered you.',
      close: 'People kept looking from one of you to the other.',
      lost: 'The paintings did the talking tonight. Next time, you will too.',
      tie: 'Two works of art, side by side.',
      group: 'This one belongs on the wall.',
    },
  },
  interview: {
    file: 'interview.jpg', far: 628, near: 1490, card: [1300, 316], hear: 'morning',
    lights: [[138, 65, 67], [933, 437, 45]],
    party: ['#1c36c9', '#111111', '#f3e3bd', '#ffffff', '#e0903a'],
    lines: {
      win: 'They offered you the job before you sat down.',
      close: 'They asked both of you to come back.',
      lost: 'They kept your portfolio, and that door is still open.',
      tie: 'They are thinking about hiring you both.',
      group: 'They have found their new editor.',
    },
  },
  museum: {
    file: 'museum.jpg', far: 693, near: 1484, card: [1300, 330], hear: 'morning',
    lights: [],
    party: ['#2446d8', '#c8ccd2', '#ffffff', '#8fbf6a', '#f3e3bd'],
    lines: {
      win: 'The whole group followed you, and not only for the statues.',
      close: 'They could not decide which of you to follow.',
      lost: 'The tour was yours, and tomorrow you can lead it in something new.',
      tie: 'The group split in two, and both halves were happy.',
      group: 'Now they know who to follow.',
    },
  },
  talk: {
    file: 'talk.jpg', far: 727, near: 1482, card: [1300, 339],
    lights: [[890, 45, 67], [487, 834, 67], [689, 920, 45]],
    party: ['#2a50ff', '#8fb0ff', '#ffd9a8', '#ffffff', '#1a2a7a'],
    lines: {
      win: 'Eight hundred people stood up for you.',
      close: 'The applause went on for both of you.',
      lost: 'They will remember what you said. Now let us work on how you walk in.',
      tie: 'Two speakers, and one very long applause.',
      group: 'The stage belongs to this one.',
    },
  },
  airport: {
    file: 'airport.jpg', far: 700, near: 1484, card: [1300, 332], hear: 'morning',
    lights: [[625, 619, 67], [6, 638, 25], [39, 637, 25]],
    party: ['#f2a7a0', '#f7cfa5', '#b9a7d6', '#7fa07a', '#ffffff'],
    lines: {
      win: 'You stepped off the plane, and the meeting was already yours.',
      close: 'They held the door for both of you.',
      lost: 'A long flight, and a good look to build on.',
      tie: 'Two travelers, both ready for anything.',
      group: 'First class, whatever the ticket says.',
    },
  },
  market: {
    file: 'market.jpg', far: 587, near: 1493, card: [1300, 307], hear: 'morning',
    lights: [],
    party: ['#e8358c', '#f2b01e', '#1f9e97', '#ef6a4c', '#ffffff'],
    lines: {
      win: 'You came to take the pictures, and ended up in them.',
      close: 'The camera liked you both.',
      lost: 'The light was still good, and you have the photos to prove it.',
      tie: 'One market, and two people worth a picture.',
      group: 'Somebody take a picture of this one.',
    },
  },
  brunch: {
    file: 'brunch.jpg', far: 554, near: 1496, card: [1300, 301], hear: 'morning',
    lights: [[340, 460, 30], [422, 446, 30], [678, 442, 30]],
    party: ['#8f7bd6', '#f4b41a', '#5b8fd0', '#f3e3bd', '#ffffff'],
    lines: {
      win: 'They asked about your outfit before they ordered.',
      close: 'They wanted to know where you both shop.',
      lost: 'Your stories were still the best at the table.',
      tie: 'The table wants both of you to sit in the middle.',
      group: 'Save this one the best seat.',
    },
  },
  restaurant: {
    file: 'restaurant.jpg', far: 547, near: 1496, card: [1300, 300],
    lights: [[401, 190, 101], [848, 168, 101], [796, 480, 34], [889, 480, 34], [52, 670, 34], [917, 668, 34]],
    party: ['#d97a2b', '#1f3566', '#c79a4b', '#f3e3bd', '#ffffff'],
    lines: {
      win: 'Every table is taken, and everyone knows who the boss is.',
      close: 'The guests raised a glass to both of you.',
      lost: 'The food was wonderful, and the next look will match it.',
      tie: 'Two bosses, and one very lucky restaurant.',
      group: 'Everyone, please meet the boss.',
    },
  },
  street: {
    file: 'street.jpg', far: 755, near: 1479, card: [1300, 346], hear: 'morning', extra: 'flash',
    lights: [[125, 340, 80], [319, 283, 50], [528, 283, 50], [329, 373, 40], [512, 373, 40]],
    party: ['#111111', '#f3e3bd', '#a3202f', '#d9a441', '#ffffff'],
    lines: {
      win: 'You had not even reached the door, and every camera had turned to you.',
      close: 'The photographers ran back and forth between you.',
      lost: 'They missed you this time. There are nine more blocks, and nine more chances.',
      tie: 'Two looks, and both are in tomorrow’s pictures.',
      group: 'This is the picture everyone will share.',
    },
  },
  snow: {
    file: 'snow.jpg', far: 640, near: 1488, card: [1300, 319], extra: 'snow',
    lights: [
      ...[[72, 50], [144, 84], [218, 118], [293, 147], [376, 167], [464, 177], [554, 173], [638, 158], [714, 134], [788, 103], [862, 64], [927, 23], [21, 211], [89, 244], [155, 270], [222, 290], [289, 308], [360, 320], [432, 328], [503, 328], [572, 323], [636, 313]].map(([x, y]) => [x, y, 52]),
      [137, 730, 80],
    ],
    party: ['#ffffff', '#cfd8ff', '#f6d58a', '#b0344a', '#7fa58c'],
    lines: {
      win: 'The hot chocolate can wait. Nobody wants this evening to end.',
      close: 'The whole rink slowed down to look at both of you.',
      lost: 'You still laughed all evening, and there is a third date to dress for.',
      tie: 'Two lovely looks, and one very lucky rink.',
      group: 'This one could melt the ice.',
    },
  },
  beach: {
    file: 'beach.jpg', far: 546, near: 1496, card: [1300, 300], hear: 'morning',
    lights: [[179, 627], [260, 683], [353, 614], [426, 728], [498, 655], [560, 773], [616, 605], [674, 703], [314, 784], [213, 745], [470, 801], [706, 797]].map(([x, y], i) => [x, y, 18 + (i % 3) * 7, '#ffffff']),
    party: ['#f58a7a', '#2bb8b4', '#ffd166', '#fff1dc', '#ffffff'],
    lines: {
      win: 'You have only just arrived, and you are already invited back.',
      close: 'They saved the two best seats for both of you.',
      lost: 'The sea was lovely and so was lunch, and summer is long.',
      tie: 'Two rays of sunshine at one table.',
      group: 'The best view today is not the sea.',
    },
  },
  concert: {
    file: 'concert.jpg', far: 600, near: 1492, card: [1300, 310], hear: 'stage', spot: true,
    lights: [
      ...[[34, 333], [258, 369], [714, 369], [914, 333]].map(([x, y]) => [x, y, 130, '#3fe0dc']),
      ...[[159, 369], [806, 369]].map(([x, y]) => [x, y, 130, '#ff5fae']),
    ],
    party: ['#2bb8b4', '#e8358c', '#f2a24a', '#ffffff', '#6a3fa0'],
    lines: {
      win: 'The band asked who you were.',
      close: 'The lights could not decide which of you to follow.',
      lost: 'You had the best spot in the room, and the band plays again tomorrow.',
      tie: 'Two stars, and neither of them on the stage.',
      group: 'Turn the lights this way.',
    },
  },
  pitch: {
    file: 'pitch.jpg', far: 465, near: 1503, card: [1300, 284], hear: 'morning', lights: [],
    party: ['#1f3566', '#8a9a5b', '#d9a441', '#f3e3bd', '#ffffff'],
    lines: {
      win: 'The client said yes before you reached the last page.',
      close: 'The client would like to work with both of you.',
      lost: 'They liked your ideas. Next time your look will help you sell them.',
      tie: 'The client asked if you two would work together.',
      group: 'The client has made up their mind.',
    },
  },
  lead: {
    file: 'pitch.jpg', far: 465, near: 1503, card: [1300, 284], hear: 'morning', lights: [],
    party: ['#1f3566', '#8a9a5b', '#d9a441', '#f3e3bd', '#ffffff'],
    lines: {
      win: 'The rain has stopped, and everyone knows who is in charge.',
      close: 'The team would happily follow either of you.',
      lost: 'The rain has stopped, the job is still yours, and tomorrow is day two.',
      tie: 'The team is asking if it can have two leaders.',
      group: 'The team has found its leader.',
    },
  },
}
