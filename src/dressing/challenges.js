// The style challenges. No pictures and no scoring here: judge.js does that.
//
// dress: the range that fits the event, from 0 (beach) over 1 (casual),
// 2 (smart) and 3 (dressy) to 4 (black tie). moods: what the goal calls for,
// from MOODS in judge.js. rules: what the place asks for, from RULES there.
// know: the hint for those rules. Each challenge has more than one weather.

// feel: how much to wear, from WARMTH in judge.js.
const at = (f, sky, feel, more = {}) => ({ temp: `${f}°F / ${Math.round((f - 32) / 1.8)}°C`, sky, feel, ...more })

// his: the look that a man earns, where hers has a coat that is not for him.
export const heroOf = ({ hero, his }, him) => (him && his) || hero
export const CHALLENGES = [
  { id: 'pitch', name: 'The big pitch', role: 'The founder of a small design studio', place: 'A glass meeting room downtown, 10 am', goal: 'Win the client’s trust, and look full of ideas', dress: [2, 3.2], moods: ['strong', 'polish'], rules: ['tailored'],
    know: 'The client wears suits, and while you do not have to, one sharp line will help you.', weather: [at(61, 'clear and mild', 'mild'), at(75, 'warm and sunny', 'warm')] },
  { id: 'gala', name: 'Museum gala', role: 'The guest speaker of the evening', place: 'A marble staircase, 8 pm', goal: 'Be the photo everyone remembers', dress: [2.6, 4], moods: ['bold', 'polish'], rules: ['long'],
    know: 'The invitation says black tie, and although there is a cloakroom, the photos are taken outside.', weather: [at(57, 'a clear, fresh night', 'mild'), at(72, 'a warm summer night', 'warm')] },
  { id: 'wedding', name: 'Garden wedding', role: 'An old friend of the couple', place: 'A lawn with a long table, 3 pm', goal: 'Look joyful and polished, and leave the spotlight to the couple', dress: [2, 3.4], moods: ['soft', 'polish'], rules: ['grass', 'notwhite'],
    know: 'The whole party is on grass, and white is best left to the couple.', weather: [at(77, 'sunny', 'warm', { sun: true }), at(63, 'soft clouds', 'mild')] },
  { id: 'interview', name: 'The job interview', role: 'A candidate for a junior editor job', place: 'A fashion magazine, 9 am', goal: 'Come across as reliable, with a point of view', dress: [1.9, 3], moods: ['strong', 'calm'], rules: ['tailored', 'bag'],
    know: 'You are bringing your portfolio, and these are people who notice details.', weather: [at(59, 'dry and bright', 'mild'), at(73, 'a warm morning', 'warm')] },
  { id: 'opening', name: 'Gallery opening', role: 'The artist whose work is on the walls', place: 'A white gallery, 7 pm', goal: 'Be remembered as clearly as your paintings', dress: [1.7, 3.4], moods: ['bold', 'strong'], rules: ['statement'],
    know: 'With white walls and white light, whatever you wear is going to stand out.', weather: [at(64, 'a mild evening', 'mild'), at(62, 'light rain', 'mild', { rain: true })] },
  { id: 'lunch', name: 'Meeting the family', role: 'Meeting your partner’s family for the first time', place: 'Sunday lunch at a big kitchen table', goal: 'Look warm, at ease and like yourself', dress: [1.2, 2.5], moods: ['soft', 'calm'], rules: ['easy'],
    know: 'There will be stairs, a very friendly dog, and a tour of the garden.', weather: [at(66, 'sun and clouds', 'mild'), at(76, 'a sunny day', 'warm')] },
  { id: 'lead', name: 'First day in charge', role: 'The new head of the team', place: 'A walk to the station, then an open office', goal: 'Look like the lead, and like someone people can talk to', dress: [1.7, 2.9], moods: ['strong', 'calm'], rules: ['walk'],
    know: 'You have a twenty minute walk from the station ahead of you.', weather: [at(50, 'steady rain', 'cool', { rain: true }), at(60, 'showers', 'mild', { rain: true })] },
  { id: 'market', name: 'Photo assignment', role: 'A travel photographer on assignment', place: 'A seaside market, on your feet until noon', goal: 'Stay fresh, and look like you belong in the picture', dress: [0.6, 2.1], moods: ['play', 'soft'], rules: ['walk', 'bag'],
    know: 'You will be walking for hours and carrying your own gear.', weather: [at(90, 'hot, no shade', 'hot', { sun: true }), at(79, 'sunny', 'warm', { sun: true })] },
  { id: 'birthday', name: 'Rooftop birthday', role: 'The birthday host', place: 'A roof with string lights, 9 pm', goal: 'Start the party just by walking in', dress: [1.8, 3.6], moods: ['bold', 'play'], rules: ['statement'],
    know: 'By ten o’clock the whole roof turns into a dance floor.', weather: [at(70, 'warm air', 'warm'), at(58, 'a cool breeze', 'mild')] },
  { id: 'concert', name: 'Front-row concert', role: 'A music critic with a backstage pass', place: 'A packed concert hall, standing', goal: 'Look like you know the band', dress: [0.8, 2.7], moods: ['strong', 'bold'], rules: ['stand'],
    know: 'You will be on your feet for three hours.', weather: [at(55, 'dry', 'mild'), at(75, 'a warm evening', 'warm')] },
  { id: 'snow', name: 'Ice skating date', role: 'On a second date', place: 'An ice rink, then hot chocolate', goal: 'Look warm and cozy, and a little flirty', dress: [0.8, 2.6], moods: ['soft', 'play'], rules: ['easy'],
    know: 'You will be outside for about two hours before the hot chocolate.', weather: [at(29, 'snowing', 'cold', { snow: true }), at(34, 'fresh snow on the ground', 'cold', { snow: true })] },
  { id: 'talk', name: 'The keynote speech', role: 'The keynote speaker', place: 'A stage in front of 800 people', goal: 'Look calm and sure, and keep all eyes on your words', dress: [2, 3.3], moods: ['strong', 'calm'], rules: ['plain'],
    know: 'You will be up on a big screen, where busy prints tend to flicker.', weather: [at(68, 'pleasant, warm stage lights', 'warm'), at(52, 'chilly outside', 'mild')] },
  { id: 'beach', name: 'Beach club lunch', role: 'A new friend’s guest for the day', place: 'A wooden deck right by the water', goal: 'Look sunny and easy to be around', dress: [0.7, 2.2], moods: ['play', 'soft'], rules: ['easy'],
    know: 'The deck has gaps between the boards, and lunch turns into a walk on the sand.', weather: [at(88, 'hot sun', 'hot', { sun: true }), at(80, 'sunny, light breeze', 'warm', { sun: true })] },
  { id: 'festival', name: 'Summer music festival', role: 'The friend who got everyone tickets', place: 'A field with three stages, all day', goal: 'Be easy to spot in the crowd', dress: [0.6, 2.3], moods: ['bold', 'play'], rules: ['walk'],
    know: 'The stages are far apart, and you want to see all three.', weather: [at(86, 'hot and sunny', 'hot', { sun: true }), at(76, 'warm with some clouds', 'warm')] },
  { id: 'terrace', name: 'Dinner on the terrace', role: 'On a first date', place: 'A small restaurant by the sea, 8 pm', goal: 'Look relaxed, with a little mystery', dress: [1.6, 3.1], moods: ['soft', 'bold'], rules: ['easy'],
    know: 'The way there is all old stone steps.', weather: [at(75, 'a warm evening', 'warm'), at(66, 'a soft sea breeze', 'mild')] },
  { id: 'boat', name: 'Sunset sail', role: 'The captain’s guest', place: 'A white sailboat, late afternoon', goal: 'Look polished, even when the wind picks up', dress: [1.2, 2.7], moods: ['polish', 'calm'], rules: ['easy'],
    know: 'The deck moves, and there is nowhere to hide from the wind.', weather: [at(78, 'sunny and windy', 'warm', { sun: true, wind: true }), at(67, 'bright and windy', 'mild', { sun: true, wind: true })] },
  { id: 'airport', name: 'Flying to a big meeting', role: 'A traveler with one small bag', place: 'Check-in, a long flight, and a meeting', goal: 'Step off the plane as calm as you got on', dress: [1, 2.5], moods: ['calm', 'soft'], rules: ['walk', 'bag'],
    know: 'It is a long way to the gate, and you keep everything with you.', weather: [at(65, 'mild at both ends', 'mild'), at(74, 'warm when you land', 'warm')] },
  { id: 'awards', name: 'Awards night', role: 'One of the nominees', place: 'A red carpet and a ballroom, 7 pm', goal: 'Look like a winner before the envelope opens', dress: [2.7, 4], moods: ['bold', 'strong'], rules: ['long', 'statement'],
    know: 'It is black tie, and the cameras are waiting.', weather: [at(76, 'a warm evening', 'warm'), at(63, 'clear and mild', 'mild')] },
  { id: 'brunch', name: 'Brunch with friends', role: 'The friend with the best stories', place: 'A sunny courtyard, 11 am', goal: 'Look fresh, and give them something to ask about', dress: [1, 2.5], moods: ['play', 'polish'], rules: ['statement'],
    know: 'These friends notice everything, and they will tell you.', weather: [at(77, 'sunny', 'warm', { sun: true }), at(64, 'a bright morning', 'mild')] },
  { id: 'reunion', name: 'Class reunion', role: 'A classmate nobody has seen in years', place: 'The old school garden, 6 pm', goal: 'Look successful without having to say so', dress: [1.7, 3.1], moods: ['strong', 'polish'], rules: ['grass'],
    know: 'Drinks are on the lawn, right where you used to have lunch.', weather: [at(73, 'a golden evening', 'warm'), at(61, 'dry and mild', 'mild')] },
  { id: 'street', name: 'Fashion week', role: 'A guest on the way to the fashion shows', place: 'A busy sidewalk full of photographers', goal: 'Be the look every photographer wants', dress: [1.2, 3.2], moods: ['bold', 'strong'], rules: ['statement', 'walk'],
    know: 'The shows are ten blocks apart, and the best pictures happen on the way.', weather: [at(84, 'hot and bright', 'hot', { sun: true }), at(65, 'mild and clear', 'mild')] },
  { id: 'museum', name: 'Leading a museum tour', role: 'The guide for a group of artists', place: 'White paths between tall statues', goal: 'Look thoughtful, and easy to talk to', dress: [1.2, 2.7], moods: ['calm', 'soft'], rules: ['walk'],
    know: 'The tour takes two hours, and there is very little shade.', weather: [at(80, 'sunny', 'warm', { sun: true }), at(87, 'hot and still', 'hot', { sun: true })] },
  { id: 'salsa', name: 'First salsa class', role: 'A beginner at your very first class', place: 'A crowded dance studio, 9 pm', goal: 'Look like you already know the steps', dress: [1, 2.7], moods: ['play', 'bold'], rules: ['easy'],
    know: 'You will be turning, stepping and laughing for two hours.', weather: [at(78, 'warm and busy', 'warm'), at(85, 'a hot summer night', 'hot')] },
  { id: 'restaurant', name: 'Restaurant opening night', role: 'The owner of a new restaurant', place: 'Your own dining room, opening night', goal: 'Make every guest feel welcome, and look like the boss', dress: [1.9, 3.2], moods: ['strong', 'soft'], rules: ['easy'],
    know: 'You will be on your feet between the kitchen and forty guests.', weather: [at(72, 'warm inside', 'warm'), at(62, 'a mild night', 'mild')] },
  // House of Nova: a good score earns the hero look of a drop. They are picked in
  // the boutique, and only one of them is in each full round of the others, so
  // that the game never feels like an advertisement.
  { id: 'nova-volume', drop: 'volume', hero: 'red-gloss', name: 'The winter show', role: 'A guest in the front row', place: 'A House of Nova show, in an open courtyard', goal: 'Be bold and playful, and stay warm to the last look', dress: [1.4, 3], moods: ['bold', 'play'], rules: ['statement'],
    know: 'Everyone will be wearing something big, so decide where you want your volume to go.', weather: [at(36, 'clear and freezing', 'cold'), at(52, 'cool and bright', 'cool')] },
  { id: 'nova-texture', drop: 'texture', hero: 'snow-cape', his: 'honey-slash', name: 'The studio visit', role: 'A stylist for the day', place: 'The House of Nova knit studio, noon', goal: 'Show that soft can also be sure of itself', dress: [1.6, 3], moods: ['soft', 'polish'], rules: ['easy'],
    know: 'They will want to touch your fabrics, so give them more than one to enjoy.', weather: [at(47, 'grey and crisp', 'cool'), at(58, 'soft light', 'mild')] },
  { id: 'nova-showpiece', drop: 'showpiece', hero: 'red-train', his: 'burgundy-braid', name: 'Closing the runway show', role: 'The model who closes the runway show', place: 'The House of Nova finale, 9 pm', goal: 'Earn the biggest applause of the night', dress: [2.6, 4], moods: ['bold', 'polish'], rules: ['statement'],
    know: 'One star is enough for any look, so let everything else hold it up.', weather: [at(56, 'a cool, clear night', 'mild'), at(74, 'a warm night', 'warm')] },
]
