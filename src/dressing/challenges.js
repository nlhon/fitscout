// The style challenges. No pictures and no scoring here: judge.js does that.
//
// dress: the range that fits the event, from 0 (beach) over 1 (casual),
// 2 (smart) and 3 (dressy) to 4 (black tie). moods: what the goal calls for,
// from MOODS in judge.js. rules: what the place asks for, from RULES there.
// know: the hint for those rules. Each challenge has more than one weather.

// feel: how much to wear, from WARMTH in judge.js.
const at = (f, sky, feel, more = {}) => ({ temp: `${f}°F / ${Math.round((f - 32) / 1.8)}°C`, sky, feel, ...more })

export const CHALLENGES = [
  { id: 'pitch', name: 'The big pitch', role: 'Founder of a small design studio', place: 'A glass meeting room downtown, 10 am', goal: 'Win the client’s trust, and look like the one with the ideas', dress: [2, 3.2], moods: ['strong', 'polish'], rules: ['tailored'],
    know: 'The client wears suits, and while you do not have to, one sharp line will help you.', weather: [at(61, 'clear and mild', 'mild'), at(46, 'grey and chilly', 'cool')] },
  { id: 'gala', name: 'Museum gala', role: 'Guest speaker of the evening', place: 'A marble staircase, 8 pm', goal: 'Be the photo everyone remembers', dress: [2.6, 4], moods: ['bold', 'polish'], rules: ['long'],
    know: 'The invitation says black tie, and although there is a cloakroom, the photos are taken outside.', weather: [at(57, 'a clear, fresh night', 'mild'), at(72, 'a warm summer night', 'warm')] },
  { id: 'wedding', name: 'Garden wedding', role: 'Old friend of the couple', place: 'A lawn with a long table, 3 pm', goal: 'Look joyful and polished, and leave the spotlight to the couple', dress: [2, 3.4], moods: ['soft', 'polish'], rules: ['grass', 'notwhite'],
    know: 'The whole party is on grass, and white is best left to the couple.', weather: [at(77, 'sunny', 'warm', { sun: true }), at(63, 'soft clouds', 'mild')] },
  { id: 'interview', name: 'The job interview', role: 'Applying as junior editor', place: 'A fashion magazine, 9 am', goal: 'Come across as reliable, with a point of view', dress: [1.9, 3], moods: ['strong', 'calm'], rules: ['tailored', 'bag'],
    know: 'You are bringing your portfolio, and these are people who notice details.', weather: [at(59, 'dry and bright', 'mild'), at(43, 'windy', 'cool', { wind: true })] },
  { id: 'opening', name: 'Gallery opening', role: 'The artist on the wall', place: 'A white gallery, 7 pm', goal: 'Be remembered as clearly as your paintings', dress: [1.7, 3.4], moods: ['bold', 'strong'], rules: ['statement'],
    know: 'With white walls and white light, whatever you wear is going to stand out.', weather: [at(64, 'a mild evening', 'mild'), at(48, 'light rain', 'cool', { rain: true })] },
  { id: 'lunch', name: 'Meeting the family', role: 'Someone they are curious about', place: 'Sunday lunch at a big kitchen table', goal: 'Look warm, at ease and like yourself', dress: [1.2, 2.5], moods: ['soft', 'calm'], rules: ['easy'],
    know: 'There will be stairs, a very friendly dog, and a tour of the garden.', weather: [at(66, 'sun and clouds', 'mild'), at(45, 'crisp', 'cool')] },
  { id: 'lead', name: 'First day in charge', role: 'New head of the team', place: 'A walk to the station, then an open office', goal: 'Look like the lead, and like someone people can talk to', dress: [1.7, 2.9], moods: ['strong', 'calm'], rules: ['walk'],
    know: 'You have a twenty minute walk from the station ahead of you.', weather: [at(50, 'steady rain', 'cool', { rain: true }), at(60, 'showers', 'mild', { rain: true })] },
  { id: 'market', name: 'Market morning', role: 'Travel photographer on assignment', place: 'A seaside market, on your feet until noon', goal: 'Stay fresh, and look like you belong in the picture', dress: [0.6, 2.1], moods: ['play', 'soft'], rules: ['walk', 'bag'],
    know: 'You will be walking for hours and carrying your own gear.', weather: [at(90, 'hot, no shade', 'hot', { sun: true }), at(79, 'sunny', 'warm', { sun: true })] },
  { id: 'birthday', name: 'Rooftop birthday', role: 'The birthday host', place: 'A roof with string lights, 9 pm', goal: 'Start the party just by walking in', dress: [1.8, 3.6], moods: ['bold', 'play'], rules: ['statement'],
    know: 'By ten o’clock the whole roof turns into a dance floor.', weather: [at(70, 'warm air', 'warm'), at(58, 'a cool breeze', 'mild')] },
  { id: 'concert', name: 'Front row', role: 'Music critic with a backstage pass', place: 'A packed concert hall, standing', goal: 'Look like you know the band', dress: [0.8, 2.7], moods: ['strong', 'bold'], rules: ['stand'],
    know: 'You will be on your feet for three hours.', weather: [at(55, 'dry', 'mild'), at(41, 'cold outside', 'cool')] },
  { id: 'snow', name: 'First snow', role: 'Half of a second date', place: 'An ice rink, then hot chocolate', goal: 'Look cozy, with a spark', dress: [0.8, 2.6], moods: ['soft', 'play'], rules: ['easy'],
    know: 'You will be outside for about two hours before the hot chocolate.', weather: [at(29, 'snowing', 'cold', { snow: true }), at(34, 'fresh snow on the ground', 'cold', { snow: true })] },
  { id: 'talk', name: 'Center stage', role: 'Keynote speaker', place: 'A stage in front of 800 people', goal: 'Look calm and sure, and keep all eyes on your words', dress: [2, 3.3], moods: ['strong', 'calm'], rules: ['plain'],
    know: 'You will be up on a big screen, where busy prints tend to flicker.', weather: [at(68, 'pleasant, warm stage lights', 'warm'), at(52, 'chilly outside', 'mild')] },
  // House of Nova: a good score earns the hero look of a drop. They come up in the
  // draw like the others, and can be picked in the boutique.
  { id: 'nova-volume', drop: 'volume', hero: 'red-gloss', name: 'The winter show', role: 'Guest in the front row', place: 'A House of Nova show, in an open courtyard', goal: 'Be bold and playful, and stay warm to the last look', dress: [1.4, 3], moods: ['bold', 'play'], rules: ['statement'],
    know: 'Everyone will be wearing something big, so decide where you want your volume to go.', weather: [at(36, 'clear and freezing', 'cold'), at(44, 'a cold wind', 'cool', { wind: true })] },
  { id: 'nova-texture', drop: 'texture', hero: 'snow-cape', name: 'The studio visit', role: 'Stylist for a day', place: 'The House of Nova knit studio, noon', goal: 'Show that soft can also be sure of itself', dress: [1.6, 3], moods: ['soft', 'polish'], rules: ['easy'],
    know: 'They will want to touch your fabrics, so give them more than one to enjoy.', weather: [at(47, 'grey and crisp', 'cool'), at(58, 'soft light', 'mild')] },
  { id: 'nova-showpiece', drop: 'showpiece', hero: 'red-train', name: 'The closing look', role: 'The last look on the runway', place: 'The House of Nova finale, 9 pm', goal: 'Leave the room silent, then clapping', dress: [2.6, 4], moods: ['bold', 'polish'], rules: ['statement'],
    know: 'One star is enough for any look, so let everything else hold it up.', weather: [at(56, 'a cool, clear night', 'mild'), at(48, 'cold backstage', 'cool')] },
]
