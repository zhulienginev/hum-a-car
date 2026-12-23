// Cars, and the one piece of real physics in the building:
//   firing frequency = rpm / 60 x power strokes per revolution
// Your hum has a frequency, so in any given engine it implies an rpm.
import { profile } from './codec.js';

// Front to back. 0 is hood height, 1 is the highest roof the codec can store.
export const BODIES = {
  sedan: profile([[0, .1], [.22, .2], [.38, .92], [.66, 1], [.82, .3], [1, .24]]),
  hatch: profile([[0, .12], [.2, .22], [.38, .95], [.78, 1], [1, .55]]),
  wagon: profile([[0, .1], [.22, .2], [.36, .95], [.6, 1], [1, .92]]),
  coupe: profile([[0, .05], [.3, .14], [.5, .95], [.62, 1], [1, .2]]),
  roadster: profile([[0, .1], [.34, .2], [.46, .75], [.54, .2], [1, .22]]),
  wedge: profile([[0, 0], [.3, .35], [.5, 1], [.62, .95], [1, .6]]),
  round: profile([[0, .2], [.25, .55], [.5, 1], [.75, .6], [1, .1]]),
  pickup: profile([[0, .3], [.22, .36], [.34, 1], [.54, 1], [.6, .3], [1, .3]]),
  offroad: profile([[0, .34], [.24, .38], [.32, 1], [.9, 1], [1, .95]]),
  van: profile([[0, .9], [.08, 1], [1, 1]]),
  truck: profile([[0, 1], [.28, 1], [.34, .15], [1, .1]]),
  tractor: profile([[0, .3], [.45, .34], [.55, 1], [.9, 1], [1, .4]]),
  cigar: profile([[0, 0], [.4, .3], [.52, .8], [.6, 1], [.7, .5], [1, 0]]),
};
export const BODY_NAMES = { sedan: 'a sedan', hatch: 'a hatchback', wagon: 'a wagon', coupe: 'a coupe', roadster: 'a roadster', wedge: 'a wedge', round: 'a jelly mold', pickup: 'a pickup', offroad: 'an off-roader', van: 'a van', truck: 'a truck cab', tractor: 'a tractor', cigar: 'a cigar with wheels' };

const c = (id, name, layout, fires, idle, red, body, rough, line) => ({ id, name, layout, fires, idle, red, body, rough, line });
export const CARS = [
  c('mtz', 'Belarus MTZ-80', 'inline-4 diesel tractor', 2, 600, 2300, 'tractor', .7, 'You hummed a field. Someone is now stuck behind you for 14 km.'),
  c('uaz', 'UAZ-452 “Bukhanka”', 'inline-4', 2, 700, 4200, 'van', .5, 'A loaf of bread with a gearbox. Your melody was equally aerodynamic.'),
  c('trabant', 'Trabant 601', 'two-cylinder two-stroke', 2, 900, 4500, 'sedan', .85, 'One part oil, thirty-three parts gasoline, zero parts melody.'),
  c('fiat126', 'Fiat 126', 'inline-2', 1, 850, 5200, 'hatch', .6, 'Small, brave, slightly out of breath. The car is similar.'),
  c('2cv', 'Citroën 2CV', 'flat-2', 1, 800, 5800, 'round', .55, 'Built to cross a plowed field without breaking eggs. Your hum broke several.'),
  c('beetle', 'Volkswagen Beetle', 'air-cooled flat-4', 2, 800, 4600, 'round', .5, 'The engine is in the wrong end. So was the chorus.'),
  c('lada', 'Lada 2101', 'inline-4', 2, 850, 6000, 'sedan', .5, 'It will outlive the song, the singer and this website.'),
  c('niva', 'Lada Niva', 'inline-4', 2, 800, 5600, 'offroad', .55, 'Refuses to stop. Please take that as feedback on the humming.'),
  c('octavia', 'Škoda Octavia 2.0 TDI', 'inline-4 diesel', 2, 800, 4900, 'hatch', .35, 'Sensible, enormous trunk, already in your mirror. A very practical hum.'),
  c('golf', 'Volkswagen Golf GTI', 'inline-4 turbo', 2, 800, 6800, 'hatch', .2, 'A respectable hum with ideas above its station.'),
  c('fiesta', 'Ford Fiesta 1.0', 'inline-3 turbo', 1.5, 850, 6500, 'hatch', .3, 'Three cylinders. You also missed one.'),
  c('mx5', 'Mazda MX-5', 'inline-4', 2, 850, 7200, 'roadster', .2, 'Cheerful, light, no roof over your head. Somebody is about to wave at you.'),
  c('s2000', 'Honda S2000', 'inline-4', 2, 850, 9000, 'roadster', .15, 'Nothing happens until 6,000 rpm. Then everybody in the office turns around.'),
  c('rx7', 'Mazda RX-7', 'twin-rotor Wankel', 2, 800, 8000, 'coupe', .4, 'No pistons. No verse, no chorus either, but no pistons.'),
  c('volvo', 'Volvo 850 T-5R', 'inline-5 turbo', 2.5, 800, 6200, 'wagon', .35, 'The box it came in. Please return it to IKEA.'),
  c('quattro', 'Audi Quattro', 'inline-5 turbo', 2.5, 850, 7000, 'coupe', .45, 'A forest, gravel, spectators standing in the wrong place. Terrific warble.'),
  c('m3', 'BMW M3 (E46)', 'inline-6', 3, 850, 8000, 'coupe', .2, 'Smooth all the way up. We could not detect a turn signal.'),
  c('supra', 'Toyota Supra (A80)', 'inline-6 twin-turbo', 3, 750, 6800, 'coupe', .3, 'Stock, it hums well. Nobody has ever heard a stock one.'),
  c('gt3', 'Porsche 911 GT3', 'flat-6', 3, 900, 9000, 'round', .3, 'Same shape as every hum before it, and somehow better.'),
  c('scania', 'Scania V8', 'V8 diesel truck', 4, 500, 2400, 'truck', .5, 'Your hum has eighteen tonnes on the back and a lunch to deliver.'),
  c('mustang', 'Ford Mustang GT', 'V8', 4, 650, 7400, 'coupe', .5, 'Loud, confident, and drifting gently toward the crowd.'),
  c('f150', 'Ford F-150', 'V8', 4, 650, 6000, 'pickup', .4, 'Bought for hauling. Used for humming to work alone.'),
  c('phantom', 'Rolls-Royce Phantom', 'V12', 6, 600, 5600, 'sedan', .08, 'So refined that we had to check the microphone was on.'),
  c('viper', 'Dodge Viper', 'V10', 5, 700, 6200, 'coupe', .5, 'All torque, no sheet music.'),
  c('458', 'Ferrari 458', 'V8', 4, 900, 9000, 'wedge', .2, 'That note costs more to service than this website.'),
  c('lfa', 'Lexus LFA', 'V10', 5, 900, 9000, 'wedge', .1, 'Yamaha helped tune the real one. Nobody helped with yours.'),
  c('aventador', 'Lamborghini Aventador', 'V12', 6, 900, 8350, 'wedge', .35, 'Subtle. No, sorry, wrong row. Not subtle.'),
  c('veyron', 'Bugatti Veyron', 'W16 quad-turbo', 8, 800, 6500, 'round', .25, 'Sixteen cylinders to carry one tune.'),
  c('f1', '2004 Formula 1 car', 'V10', 5, 4000, 19000, 'cigar', .1, 'Dogs three streets away have also identified this car.'),
  c('brm', 'BRM Type 15', 'supercharged V16', 8, 2500, 12000, 'cigar', .3, 'A 1.5-liter V16 from 1950. Glorious noise, rarely finished. Relatable.'),
];
export const EV = c('ev', 'Tesla Model 3', 'no cylinders at all', 0, 0, 0, 'round', 0, 'You said nothing. That is a perfect impression of an electric car.');
export const JAM = c('jam', 'Traffic jam', 'approximately forty engines', 0, 0, 0, 'van', 1, 'Too many notes at once. This is not a car, this is the ring road at 5:30 PM.');
export const HUMMER = c('hummer', 'Hummer H1', '6.5-liter V8 diesel', 4, 700, 3400, 'offroad', .6, 'Three samples in, the model has converged. It does not matter what you hum. You are the hummer.');
export const byId = id => [...CARS, EV, JAM, HUMMER].find(x => x.id === id);
export const rpmIn = (car, f) => f * 60 / car.fires;

const dist = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
export function bodyFit(roof) {
  return Object.entries(BODIES).map(([k, p]) => {
    const f = dist(roof, p), r = dist(roof, [...p].reverse());
    return { body: k, fit: Math.max(0, 1 - Math.min(f, r) * 1.45), dir: f <= r ? -1 : 1 }; // -1: nose on the left
  }).sort((a, b) => b.fit - a.fit);
}
export function match(s, roof) {
  const bodies = bodyFit(roof), fit = Object.fromEntries(bodies.map(b => [b.body, b]));
  return CARS.map(car => {
    const rpm = rpmIn(car, s.f0), u = Math.log(rpm / car.idle) / Math.log(car.red / car.idle);
    const over = Math.max(0, u - 1) + Math.max(0, -u);
    const rev = Math.exp(-(((u - 0.68) / 0.36) ** 2)) * Math.exp(-over * 5);
    const temper = 1 - Math.min(1, Math.abs(s.rough - car.rough) * 1.3);
    const b = fit[car.body];
    return { car, rpm, rev, temper, body: b.fit, dir: b.dir, score: rev * .46 + b.fit * .36 + temper * .18 };
  }).sort((a, b) => b.score - a.score);
}
