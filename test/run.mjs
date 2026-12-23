import { framesOf, summarize, midi2hz, hz2midi, N } from '../src/dsp.js';
import { encode, decode, pack, unpack } from '../src/codec.js';
import { match, CARS, bodyFit, BODIES, rpmIn } from '../src/garage.js';
import { hum, HUMS, engine, renderSong, GENRES, rng } from '../src/synth.js';
import { scream, SCREAMS, screech } from '../src/scream.js';
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'ok  ' : 'FAIL', n, x); if (!c) bad++; };
const tone = (f, s = 1, sr = 48000) => Float32Array.from({ length: s * sr }, (_, i) => .3 * Math.sin(2 * Math.PI * f * i / sr) + .15 * Math.sin(4 * Math.PI * f * i / sr));
for (const f of [45, 82, 110, 220, 440, 880, 1500]) { const s = summarize(framesOf(tone(f), 48000)); const c = Math.abs(1200 * Math.log2(s.f0 / f)); ok(`pitch ${f} Hz`, c < 25, c.toFixed(1) + ' cents'); }
ok('silence is silence', summarize(framesOf(new Float32Array(48000), 48000)).silent);
{ const r = rng(3), s = summarize(framesOf(Float32Array.from({ length: 96000 }, () => (r() - .5) * .5), 48000)); ok('noise is not a hum', s.noisy, JSON.stringify(s).slice(0, 80)); }
ok('firing formula: 4-cyl at 3300 rpm = 110 Hz', Math.abs(rpmIn(CARS.find(c => c.id === 'golf'), 110) - 3300) < 1e-9);
for (const id of Object.keys(HUMS)) { const s = summarize(framesOf(id === 'grandpa' ? scream('aaah', 11) : hum(id), 44100)); if (s.silent) { console.log('     ', id, 'silent'); continue; } const e = encode(s.contour), m = match(s, e.roof);
  console.log('     ', id, s.f0.toFixed(0) + 'Hz range', s.range.toFixed(1), 'rough', s.rough.toFixed(2), '|', bodyFit(e.roof)[0].body, '|', m.slice(0, 4).map(x => x.car.id + ' ' + x.score.toFixed(2) + ' ' + Math.round(x.rpm)).join(', ')); }
// Codec and engine: hum -> contour -> engine note -> contour
for (const id of ['neeow', 'ode', 'monday']) { const s = summarize(framesOf(hum(id), 44100)), e = encode(s.contour);
  const back = decode(unpack(pack(e.roof)), e.plate); ok(`share link ${id}`, Math.max(...back.map((b, i) => Math.abs(b - s.contour[i]))) < .8);
  for (const car of ['golf', 'mustang', 'trabant']) { const c = CARS.find(x => x.id === car), g = summarize(framesOf(engine(s.contour, { fires: c.fires, rough: c.rough }), 44100)); const err = g.contour.map((v, i) => Math.abs(v - s.contour[i])).sort((a, b) => a - b); ok(`${car} engine sings ${id}`, err[16] < .6, 'median error ' + err[16].toFixed(2) + ' semitones, p90 ' + err[28].toFixed(2)); } }
for (const g of Object.keys(GENRES)) { const t = performance.now(), S = renderSong(BODIES.sedan.map(h => 57 + h * 12), g); const inKey = S.steps.every(m => S.scale.includes((m - S.tonic + 120) % 12)); ok('song ' + g, inKey && S.L.every(Number.isFinite), S.seconds.toFixed(1) + 's rendered in ' + Math.round(performance.now() - t) + 'ms chords ' + S.chords); }
// Is every car reachable, and does none dominate?
{ const r = rng(11), tally = {}; const keys = Object.keys(BODIES); for (let k = 0; k < 6000; k++) { const p = BODIES[keys[Math.floor(r() * keys.length)]], q = Array.from({ length: 5 }, () => r()), mix = r(); const roof = p.map((h, i) => Math.max(0, Math.min(1, h * mix + (1 - mix) * (q[Math.floor(i / 6.5)] * .6 + .4 * q[Math.min(4, Math.floor(i / 6.5) + 1)])))); const f0 = r() < .8 ? 75 * 2 ** (r() * 2.4) : 45 * 2 ** (r() * 5); const m = match({ f0, rough: r() * .8 }, roof)[0].car.id; tally[m] = (tally[m] || 0) + 1; }
  const s = Object.entries(tally).sort((a, b) => b[1] - a[1]); console.log(s.map(x => x[0] + ':' + (x[1] / 60).toFixed(1) + '%').join(' ')); ok('every car reachable', s.length === CARS.length, s.length + '/' + CARS.length + ' missing ' + CARS.filter(c => !tally[c.id]).map(c => c.id)); ok('no car above 15%', s[0][1] / 6000 < .15); }
for (const k of SCREAMS) { const b = scream(k, 4); ok('scream ' + k, b.every(v => Number.isFinite(v) && Math.abs(v) <= .81), (b.length / 44100).toFixed(2) + 's rms ' + Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length).toFixed(2)); }
ok('screech finite', screech().every(Number.isFinite));
process.exit(bad ? 1 : 0);
