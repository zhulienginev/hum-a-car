import { rng, hash } from './synth.js';
export const TITLES = {
  euro: ['Handbrake Heart', 'Overtake My Love', 'Full Beam Tonight', 'Turn Signal (Left Me)'],
  synth: ['Midnight Toll Booth', 'Chrome Weather', 'Last Exit Before Monday', 'Neon Hazard Lights'],
  corp: ['Together We Merge', 'Synergy at the Roundabout', 'Best in Class (Q4 Mix)', 'Driving Value'],
  doom: ['Catalytic Grief', 'Rust Eternal', 'The Timing Belt Snaps', 'Black Ice, Bald Tires'],
  lofi: ['engine off, still sitting here', 'parking lot, 4 pm', 'wipers on slow', 'seat heater, no destination'],
  ska: ['Three-Point Turn (Eleven Points)', 'Parked on the Wrong Side', 'My Other Car Is a Trombone', 'Double Parked, Double Time'],
  folk: ['The Goat Has the Right of Way', 'Uncle’s Trailer', 'Wedding on the Bypass', 'Forty Watermelons in the Trunk'],
};
const ARTISTS = ['DJ Handbrake', 'The Parallel Parkers', 'Clutch and the Cargo', 'Ring Road Ensemble', 'Diesel Choir', 'Lane Assist', 'Roof Box Quartet', 'Kevin and the Spare Wheels'];
export const songName = (genre, seed) => { const r = rng(seed); return { title: TITLES[genre][Math.floor(r() * 4)], artist: ARTISTS[Math.floor(r() * ARTISTS.length)] }; };
const SEEN = {
  car: 'A car. The one input we planned for.', truck: 'A truck. Same melody, more bass.', bus: 'A bus. Long, flat and late, like most intros.', motorcycle: 'A motorcycle. No roof, so the rider is singing lead.', bicycle: 'A bicycle. Acoustic version.', train: 'A train. Prog rock, then.', boat: 'A boat. The lane keeping must be terrible.', airplane: 'An airplane. Slightly over budget for this feature.',
  person: 'That is a person. Rude, but the outline is usable.', cat: 'That is a cat. It purrs, so we are counting it.', dog: 'That is a dog. It chases cars. Close enough.', laptop: 'That is a laptop. You are at work, aren’t you.', keyboard: 'That is a keyboard. Wrong kind of instrument.', 'cell phone': 'That is a phone. Photographed with a phone. Bold.', cup: 'That is a cup. Mostly coffee, zero horsepower.', chair: 'That is a chair. Four legs, no wheels, rear-seat drive.', tv: 'That is a screen. We can see you are avoiding walking to the parking lot.', book: 'That is a book. Convertible, technically.', toilet: 'That is a toilet. We are putting this one on the album.', bottle: 'That is a bottle. Please do not drive.', banana: 'That is a banana. Best aerodynamics so far today.', 'potted plant': 'That is a plant. Finally, a green vehicle.', mouse: 'That is a mouse. Two buttons, no brakes.', pizza: 'That is a pizza. Delivery vehicle, arguably.', 'teddy bear': 'That is a teddy bear. Plush interior.',
};
export const seen = l => l ? SEEN[l] || `That is a ${l}. We checked twice. It still has an outline, so it still has a song.` : 'No car found, so we read the skyline instead. Every horizon is a melody if you lower your standards.';
const WHY = [
  [/^\s*$/, 'Blank form. Original, but we suspect that was an accident.'],
  [/shazam|song|music|melody/i, 'Songs have been recognized. Several of them. By phones, in pubs, since the early 2000s.'],
  [/car|vehicle|auto\b/i, 'People at bus stops have been doing this for free for a century.'],
  [/to-?do|task|remind/i, 'Exists on every phone on earth. None of the tasks got done.'],
  [/crypto|blockchain|nft|token/i, 'Exists, and we would rather it did not.'],
  [/uber|taxi/i, '“Uber for” anything exists. So does the pitch deck.'],
  [/\bai\b|gpt|claude|agent|llm|chatbot/i, 'By the time you finished typing this, it existed twice.'],
  [/date|dating|tinder/i, 'Exists. Ask your friends how it is going. Bring tissues.'],
  [/weather/i, 'Exists. Try the window edition, it is free.'],
  [/mainframe|cobol|z\/?os|jcl/i, 'Exists since 1964. Still running. Do not touch it.'],
  [/dog|cat|pet/i, 'Exists. Lovely, but it exists.'],
  [/calculator|spreadsheet|excel/i, 'This is a spreadsheet. Everything is a spreadsheet.'],
  [/food|recipe|cook|restaurant/i, 'Exists, below a life story and eleven ads.'],
];
const GENERIC = ['Found on page one of the search results. We did not need page two.', 'A startup did this, raised money, pivoted and is now a podcast.', 'There is a free version, a paid version and a worse version from a bank.', 'Somebody’s cousin already built it. He will show you at the wedding.', 'Exists as a browser extension with one review. The review is from the author.', 'Exists. It was on a slide in 2016 under “quick wins”.'];
export function inspect(t) {
  if (/hum/i.test(t) && /car|auto|vehicle/i.test(t)) return { pass: true, why: 'Could not find a single person who has asked for this. Approved.' };
  const k = WHY.find(([r]) => r.test(t)); return { why: k ? k[1] : GENERIC[hash(t.toLowerCase().trim()) % GENERIC.length] };
}
