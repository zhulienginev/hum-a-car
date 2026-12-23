import { Road, studio } from './scene.js';
import { analyzeFrame, toFrame, summarize, hz2midi, N, SR, WIN } from './dsp.js';
import { encode, decode, plateText, pack, unpack, bits } from './codec.js';
import { match, bodyFit, BODIES, BODY_NAMES, EV, JAM, HUMMER, byId, rpmIn } from './garage.js';
import { engine, hum, HUMS, GENRES, renderSong, hash } from './synth.js';
import { playing, ac, play, stop, mic, session } from './audio.js';
import { detect, pick, traceRoof, pathToRoof, paint, loadDetector, VEHICLES } from './vision.js';
import { Chaos, muteButton } from './chaos.js';
import { scream } from './scream.js';
import { songName, seen, inspect } from './words.js';

const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('en-US'), sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], noteName = m => NOTE[((Math.round(m) % 12) + 12) % 12] + (Math.floor(Math.round(m) / 12) - 1);
const PAINTS = ['#c4262e', '#1f5fa8', '#f2b90f', '#2f7d4f', '#e07a1f', '#eef0ee', '#5c3b86', '#2a8f97'];
const result = $('result'); let road, chaos, busy = false, hums = 0, scans = 0, borrowed = 0, crowned = false;
try { road = new Road($('road')); } catch (e) { console.warn('No WebGL', e); document.querySelector('.roadbox').style.display = 'none'; }
document.fonts?.ready.then(() => road?.car.setPlate(road.car.plateText));

/* fuel gauge: Claude usage, spent by scrolling and scanning */
let deepest = 0;
function fuel() {
  const max = document.documentElement.scrollHeight - innerHeight; deepest = Math.max(deepest, max > 0 ? scrollY / max : 0);
  const left = Math.max(0, 1 - deepest * .75 - scans * .12); if (deepest > .985 || left < .02) { $('fuelText').textContent = 'Empty. Deadline met.'; $('needle').style.transform = 'rotate(-68deg)'; } else $('needle').style.transform = `rotate(${-62 + left * 128}deg)`;
}
addEventListener('scroll', fuel, { passive: true });

/* modes */
function mode(m, focus) {
  stop(); document.body.dataset.mode = m; for (const [t, p, k] of [['tabTune', 'paneTune', 'tune'], ['tabAuto', 'paneAuto', 'auto']]) { $(t).setAttribute('aria-selected', k === m); $(t).tabIndex = k === m ? 0 : -1; $(p).hidden = k !== m; }
  if (focus) $(m === 'tune' ? 'tabTune' : 'tabAuto').focus();
}
$('tabTune').onclick = () => mode('tune'); $('tabAuto').onclick = () => mode('auto');
document.querySelector('.exits').onkeydown = e => { if (/Arrow(Left|Right)/.test(e.key)) mode(document.body.dataset.mode === 'tune' ? 'auto' : 'tune', true); };

const lock = b => { busy = b; document.querySelectorAll('.chips button, #file').forEach(x => { x.disabled = b; }); };
const show = () => { result.hidden = false; chaos?.excuse(); if (scans && !crowned) setTimeout(() => chaos?.on && chaos.heckle(), 1700); result.scrollIntoView({ behavior: 'smooth', block: 'start' }); result.focus({ preventScroll: true }); fuel(); };
const plot = roof => { const W = 480, H = 110, pts = roof.map((h, i) => [(i + .5) * W / N, H - 8 - h * (H - 24)]); const l = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''); return `<svg class="roofplot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Melody contour"><path class="f" d="${l}L${pts[N - 1][0]} ${H}L${pts[0][0]} ${H}Z"/><path class="l" d="${l}"/><path class="h" d="M0 0V${H}" visibility="hidden"/></svg>`; };
const head = u => { const h = result.querySelector('.roofplot .h'); if (!h) return; h.setAttribute('visibility', u == null ? 'hidden' : 'visible'); if (u != null) h.setAttribute('transform', `translate(${u * 480} 0)`); };

/* live view: the roof grows while you hum */
function liveRoof(frames, total) {
  const peak = Math.max(...frames.map(f => f.rms), .001), v = frames.filter(f => f.f0 && f.ap < .3 && f.rms > Math.max(.006, peak * .12)); if (v.length < 3) return;
  const ms = v.map(f => hz2midi(f.f0)).sort((a, b) => a - b), hi = ms[Math.floor(ms.length * .97)], lo = ms[Math.floor(ms.length * .03)], span = Math.max(7, hi - lo); const roof = road.target.slice();
  for (let k = 0; k < N; k++) { const a = k / N * total, b = (k + 1) / N * total, s = v.filter(f => f.t >= a && f.t < b).map(f => hz2midi(f.f0)).sort((p, q) => p - q); if (s.length) roof[k] = Math.max(0, Math.min(1, 1 - (hi - s[s.length >> 1]) / span)); else if (frames[frames.length - 1].t < a) roof[k] = .06; }
  road.set(roof);
}
const readout = f => { if (f.f0 && f.ap < .3) $('live').innerHTML = `<strong>${fmt(f.f0)} Hz</strong>, ${noteName(hz2midi(f.f0))}. In an inline-4 that is <strong>${fmt(f.f0 * 30)} rpm</strong>.`; else $('live').textContent = 'Listening. So far: silence, or an electric car.'; };

let session_ = null;
$('rec').onclick = async () => {
  if (session_) { session_.done = true; return; } if (busy) return;
  stop(); lock(true); session('play-and-record'); ac(); let m; const s = session_ = { done: false };
  try { $('recLabel').textContent = 'Asking for the microphone'; m = await mic(); } catch { session_ = null; lock(false); $('recLabel').textContent = 'Start humming'; $('live').textContent = 'No microphone access. Allow it in the browser settings, or borrow a hum below.'; return; }
  const total = 6, frames = [], t0 = performance.now(); if (road) { road.want = 9; road.set(Array(N).fill(.06)); }
  await new Promise(res => { let last = -1; const tick = () => { const t = (performance.now() - t0) / 1000; if (t - last > .014) { last = t; const f = { t, ...analyzeFrame(toFrame(m.read(), m.rate)) }; if (t > .15) frames.push(f); if (frames.length % 5 === 1) { readout(f); if (road) liveRoof(frames, total); } } $('recBar').style.transform = `scaleX(${Math.min(1, t / total)})`; $('recLabel').textContent = `Keep humming, ${Math.max(1, Math.ceil(total - t))}`; if (t < total && !s.done) requestAnimationFrame(tick); else res(); }; tick(); });
  m.close(); session('playback'); session_ = null; $('recBar').style.transform = 'scaleX(0)'; $('recLabel').textContent = 'Hum again'; lock(false); tuneResult(summarize(frames), false);
};
$('hums').innerHTML = Object.entries(HUMS).map(([k, h]) => `<button data-h="${k}">${h.label}<small>${h.sub}</small></button>`).join('');
$('hums').onclick = async e => {
  if (!busy && e.target.closest('[data-h=grandpa]')) chaos?.enter({ kind: 'biker', from: innerWidth > 860 ? 'right' : 'top', dur: 1.9, loud: 1 });
  const b = e.target.closest('button'); if (!b || busy) return; lock(true); session('playback'); ac(); const x = b.dataset.h === 'grandpa' ? scream('aaah', 11) : hum(b.dataset.h), sr = 44100, total = x.length / sr, frames = []; if (road) { road.want = 9; road.set(Array(N).fill(.06)); }
  const upto = t => { let k = frames.length; for (; (k * .016 + WIN / SR) <= t; k++) { const end = Math.floor((k * .016 + WIN / SR) * sr); if (end > x.length) break; frames.push({ t: end / sr, ...analyzeFrame(toFrame(x, sr, end)) }); } };
  let c = 0; await new Promise(res => play([x], sr, { tick: t => { upto(t); if (frames.length && c++ % 4 === 0) { readout(frames[frames.length - 1]); if (road) liveRoof(frames, total); } }, end: res })); upto(total); lock(false); borrowed++; tuneResult(summarize(frames), true);
};

/* TUNE -> AUTO */
let last;
function tuneResult(s, wasBorrowed) {
  scans++; if (road) road.want = 5; let R;
  if (s.silent || s.noisy) { const car = s.silent ? EV : JAM, contour = car.id === 'ev' ? BODIES.round.map(h => 57 + h * 7) : BODIES.van.map(() => 50); R = { car, contour, conf: 99.9, odd: true }; }
  else { const e = encode(s.contour), m = match(s, e.roof), b = bodyFit(e.roof)[0]; R = { car: m[0].car, contour: s.contour, s, m, b, dir: m[0].dir, conf: 71 + 28.6 * Math.min(1, m[0].score) ** 2 }; hums++; }
  R.borrowed = wasBorrowed; last = R; if (hums >= 3 && !crowned && !R.odd) { crowned = true; return hummer(R); } tuneTicket(R); show();
}
function stageCar(R, color) { if (!road) return; const e = encode(R.contour); road.set(R.roof || e.roof); road.car.setColor(color); road.car.setPlate(R.odd ? (R.car.id === 'ev' ? 'SHHHHHH' : 'BEEP BEEP') : plateText(e.plate)); road.turn(R.dir || 1); }
const paintOf = car => PAINTS[hash(car.id + 'x') % PAINTS.length];
function drive(R, btn) {
  const on = btn.textContent; if (btn.dataset.on) return stop(); btn.dataset.on = 1; btn.textContent = 'Stop the engine';
  chaos?.excuse(); document.querySelector('.stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (road) { road.want = 15; road.smoke = R.car.rough; }
  const end = () => { delete btn.dataset.on; btn.textContent = on; if (road) { road.want = 5; road.smoke = 0; road.car.playhead(null); } head(null); };
  if (R.car.id === 'ev') { const quiet = new Float32Array(44100 * 3); if (road) road.smoke = 0; return play([quiet], 44100, { end, tick: (t, d) => { road?.car.playhead(t / d); head(t / d); $('live').textContent = 'This is what it sounds like. Your speakers are fine.'; } }); }
  const sec = Math.max(3.2, Math.min(6, R.s?.seconds || 4)); play([engine(R.contour, { fires: R.car.fires || 2, rough: R.car.rough, seconds: sec, seed: hash(R.car.id) })], 44100, { end, tick: (t, d) => { road?.car.playhead(t / d); head(t / d); } });
}
const link = h => location.href.split('#')[0] + '#' + h;
async function send(h, btn, text) { const url = link(h), t = btn.textContent; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Hum a Car', text, url }); else { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link', url); } setTimeout(() => { btn.textContent = t; }, 1800); }

function tuneTicket(R, kicker) {
  const { car, s, m, b } = R, e = encode(R.contour), p = e.plate; stageCar(R, paintOf(car));
  const rows = R.odd ? [['Notes detected', car.id === 'ev' ? 'none' : 'all of them'], ['Cylinders', car.id === 'ev' ? '0' : 'about 160'], ['Confidence', '99.9%']]
    : [['Your pitch', `${fmt(s.f0)} Hz (${noteName(hz2midi(s.f0))})`], ['In this engine', `${fmt(rpmIn(car, s.f0))} rpm`], ...(b ? [['Roofline', `${Math.round(b.fit * 100)}% ${BODY_NAMES[b.body].replace(/^an? /, '')}`]] : []), ['Data stored', `${bits(p.span)} bits in 1 car`], ...(R.conf ? [['Confidence', `${R.conf.toFixed(1)}%, decimal is decorative`]] : [])];
  const near = m ? `<p class="also">Also considered: ${m.slice(1, 3).map(x => `<b>${x.car.name}</b>, at ${fmt(x.rpm)} rpm`).join('; ')}.</p>` : '';
  result.innerHTML = `<article class="ticket"><div class="t-main"><p class="t-kicker">${esc(kicker || 'Your hum is a')}</p><h2>${car.name}</h2><p class="t-layout">${car.layout[0].toUpperCase() + car.layout.slice(1)}</p><p class="t-line">${car.line}</p><div class="actions"><button class="main" data-a="drive">${car.id === 'ev' ? 'Hear the silence' : 'Let it hum back'}</button>${R.odd ? '' : '<button data-a="snap">Photograph this car</button><button data-a="send">Send it to someone</button>'}</div></div><div class="t-side">${plot(R.roof || e.roof)}<dl>${rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>${near}</div></article>`;
  result.onclick = ev => { const a = ev.target.closest('button'); if (!a) return; if (a.dataset.a === 'drive') drive(R, a); if (a.dataset.a === 'send') send(`h.${car.id}.${p.hi}.${Math.round(p.span * 10)}.${pack(e.roof)}`, a, `I hummed a ${car.name}.`); if (a.dataset.a === 'snap') snap(R); };
}
function hummer(R) {
  const H = { ...R, car: HUMMER, roof: BODIES.offroad, dir: -1 }; stageCar(H, '#c8a02c'); road?.car.setPlate('HUMMER');
  result.innerHTML = `<article class="ticket hummer"><div class="t-main"><p class="t-kicker">Your hum is a</p><h2>Hummer</h2><p class="t-line">${HUMMER.line}${borrowed ? ' Some of those hums were borrowed. We noticed. Still a hummer.' : ''}</p><div class="actions"><button class="main" data-a="drive">Let it hum back</button><button data-a="real">Fine, what is it really</button></div></div><div class="t-side"><dl><div><dt>Samples</dt><dd>3</dd></div><div><dt>In this engine</dt><dd>${fmt(rpmIn(HUMMER, R.s.f0))} rpm</dd></div><div><dt>Roofline</dt><dd>irrelevant</dd></div><div><dt>Confidence</dt><dd>100%</dd></div></dl><p class="also">Also considered: <b>nothing</b>.</p></div></article>`;
  result.onclick = ev => { const a = ev.target.closest('button'); if (!a) return; if (a.dataset.a === 'drive') drive(H, a); else { stop(); tuneTicket(R); show(); } }; show();
}

/* AUTO -> TUNE */
const SAMPLES = [['sedan', 'Red sedan', 'on its best behavior', '#c4262e'], ['wedge', 'Blue wedge', 'poster on a bedroom wall', '#1f5fa8'], ['van', 'White van', 'parked across two spaces', '#f1f3f0'], ['pickup', 'Black pickup', 'never carried anything', '#1d2022'], ['round', 'Yellow bubble', 'eggs in the back', '#f2b90f'], ['tractor', 'Green tractor', 'in the fast lane', '#2f7d4f']];
$('autos').innerHTML = SAMPLES.map((s, i) => `<button data-i="${i}"><i style="background:${s[3]}"></i>${s[1]}<small>${s[2]}</small></button>`).join('');
$('autos').onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; ac(); session('playback'); const s = SAMPLES[b.dataset.i]; const st = studio(BODIES[s[0]], s[3], 'SAMPLE ' + (1 + +b.dataset.i)); photo(st.canvas, { box: { ...st.box, label: 'car' }, scale: st.scale }); };
function snap(R) { stop(); mode('auto'); const e = encode(R.contour), st = studio(R.roof || e.roof, paintOf(R.car), plateText(e.plate)); photo(st.canvas, { box: { ...st.box, label: 'car' }, scale: st.scale, plate: e.plate, from: R.car }); }
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadFile(f); };
async function loadFile(f) {
  if (!f.type.startsWith('image/')) return; ac(); session('playback'); mode('auto'); const url = URL.createObjectURL(f), im = new Image(); im.src = url;
  try { await im.decode(); } catch { $('liveAuto').textContent = 'This browser cannot open that image. A JPEG or PNG will work.'; return; } finally { setTimeout(() => URL.revokeObjectURL(url), 1e3); }
  const k = Math.min(1, 960 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, c.width, c.height); photo(c, {});
}
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f && !busy) loadFile(f); });

async function photo(cv, { box, scale, plate, from }) {
  if (busy) return; lock(true); const W = cv.width, H = cv.height, say = t => { $('liveAuto').textContent = t; }; let det = box, note = '';
  if (!box) { say('Waking up the neural network. First time takes a few seconds.'); await sleep(30); try { det = pick(await detect(cv), W, H); } catch (e) { console.warn(e); note = 'The car detector did not load, so the whole photo was read as one long roof.'; } }
  say('Tracing the roofline.'); await sleep(20);
  const img = cv.getContext('2d').getImageData(0, 0, W, H), region = det ? det : { x: W * .02, y: H * .04, w: W * .96, h: H * .9, depth: .8 };
  const isCar = det && VEHICLES.includes(det.label), path = traceRoof(img, region), roof = pathToRoof(path, { inset: .07, ...(scale || {}) });
  const col = paint(img, region), contour = plate ? decode(roof, plate) : roof.map(h => 57 + h * 12), move = roof.reduce((s, h, i) => s + (i ? Math.abs(h - roof[i - 1]) : 0), 0), bpm = Math.round(GENRES[col.genre].bpm * (.94 + Math.min(.16, move * .03))), seed = hash(pack(roof) + col.name);
  scans++; lock(false); say('Side view works best. It does not have to be a car. Nothing here has to be anything.');
  songTicket({ cv, path, region, det, isCar, roof, contour, genre: col.genre, paint: col, bpm, seed, note, from }); show();
}
function drawShot(R, c, u) {
  const g = c.getContext('2d'), W = c.width; g.drawImage(R.cv, 0, 0); const lw = Math.max(3, W / 190);
  if (R.det && !R.from && R.det.score) { g.lineWidth = lw * .6; g.strokeStyle = '#fff'; g.strokeRect(R.region.x, R.region.y, R.region.w, R.region.h); }
  const L = R.path.length, k = u == null ? L : Math.floor(L * Math.min(1, u.reveal ?? 1)); g.lineJoin = 'round'; for (const [w, s] of [[lw * 2.2, '#17201c'], [lw * 1.2, '#ffc800']]) { g.beginPath(); for (let i = 0; i < k; i++) { const p = R.path[i]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.lineWidth = w; g.strokeStyle = s; g.stroke(); }
  if (u?.head != null) { const p = R.path[Math.max(0, Math.min(L - 1, Math.round((.07 + .86 * u.head) * L)))]; g.beginPath(); g.arc(p[0], p[1], lw * 3, 0, 7); g.fillStyle = '#b8121f'; g.fill(); g.lineWidth = lw; g.strokeStyle = '#fff'; g.stroke(); }
}
function songTicket(R, kicker) {
  const G = GENRES[R.genre], nm = songName(R.genre, R.seed), S = renderSong(R.contour, R.genre, { bpm: R.bpm, seed: R.seed }), key = NOTE[S.tonic] + (G.minor ? ' minor' : ' major');
  const line = R.note || (R.from ? `This is your own hum, read back off the roof of a ${R.from.name}. You have now stored a melody in a car and retrieved it. Nobody can take that away from you.` : R.det?.score ? seen(R.det.label) : R.cv ? (R.det ? 'A studio model of a car, in its natural habitat.' : seen(null)) : 'Somebody pointed a camera at a car and this came out.');
  const rows = [...(R.det?.score ? [['Detector says', `${R.det.label}, ${Math.round(R.det.score * 100)}%`]] : []), ['Genre', R.paint ? `${G.name}, because ${R.paint.name}` : G.name], ['Key', key], ['Tempo', `${R.bpm} bpm`]];
  result.innerHTML = `<article class="ticket photo"><div class="shot"></div><div class="t-right"><p class="t-kicker">${esc(kicker || (R.det && !R.isCar ? 'Not a car, but it sounds like' : 'This car is'))}</p><h2>${nm.title}</h2><p class="t-layout">by ${nm.artist}</p><p class="t-line">${line}</p><dl>${rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl><div class="actions"><button class="main" data-a="play">Play it</button><button data-a="car">Turn it back into a car</button><button data-a="send">Send it to someone</button></div></div></article>`;
  const shot = result.querySelector('.shot'), c = document.createElement('canvas');
  if (R.cv) { c.width = R.cv.width; c.height = R.cv.height; shot.append(c); let t0 = performance.now(); const rev = () => { const u = (performance.now() - t0 - 350) / 1100; drawShot(R, c, { reveal: Math.max(0, u) }); if (u < 1 && c.isConnected) requestAnimationFrame(rev); }; rev(); } else { shot.style.background = '#eceeeb'; shot.innerHTML = plot(R.roof); }
  const beat = 32 * 60 / S.bpm / 2;
  if (road) { road.set(R.roof); road.car.setColor(R.paint?.css || PAINTS[R.seed % PAINTS.length]); road.car.setPlate(R.det && !R.isCar ? 'NOT A CAR' : 'LA LA LA'); }
  result.onclick = ev => { const a = ev.target.closest('button'); if (!a) return;
    if (a.dataset.a === 'play') { if (a.dataset.on) return stop(); a.dataset.on = 1; a.textContent = 'Stop'; if (road) road.want = 11; play([S.L, S.R], S.sr, { tick: t => { const u = t < beat * 2 ? (t % beat) / beat : null; if (R.cv) drawShot(R, c, { head: u }); else head(u); road?.car.playhead(u); }, end: () => { delete a.dataset.on; a.textContent = 'Play it again'; if (R.cv) drawShot(R, c, {}); else head(null); road?.car.playhead(null); if (road) road.want = 5; } }); }
    if (a.dataset.a === 'send') send(`s.${R.genre}.${R.bpm}.${R.seed}.${pack(R.roof)}`, a, `This car is “${nm.title}” by ${nm.artist}.`);
    if (a.dataset.a === 'car') { stop(); mode('tune'); const f0 = 440 * 2 ** (([...R.contour].sort((x, y) => x - y)[N >> 1] - 69) / 12), rg = Math.max(...R.contour) - Math.min(...R.contour); hums--; tuneResult({ f0, contour: R.contour, range: rg, rough: (R.seed % 70) / 100, seconds: 4 }, true); } };
}

/* links people send each other */
function fromHash() {
  const p = location.hash.slice(1).split('.'), roof = unpack(p[4] || ''); if (!roof) return;
  if (p[0] === 'h' && byId(p[1])) { const hi = Math.min(100, Math.max(20, +p[2] || 57)), span = Math.min(48, Math.max(7, (+p[3] || 120) / 10)), contour = decode(roof, { hi, span }), f0 = 440 * 2 ** (([...contour].sort((a, b) => a - b)[N >> 1] - 69) / 12); mode('tune'); tuneTicket({ car: byId(p[1]), contour, roof, s: { f0, seconds: 4.5 }, b: bodyFit(roof)[0], dir: bodyFit(roof)[0].dir }, 'Someone hummed this at you. It is a'); show(); }
  if (p[0] === 's' && GENRES[p[1]]) { mode('auto'); songTicket({ roof, contour: roof.map(h => 57 + h * 12), genre: p[1], bpm: Math.min(200, Math.max(50, +p[2] || 110)), seed: +p[3] >>> 0, isCar: true }, 'Someone sent you a car. It goes like this'); show(); }
}
addEventListener('hashchange', fromHash);

$('ideaForm').onsubmit = e => {
  e.preventDefault(); const t = $('idea').value, v = inspect(t); $('ideaEcho').textContent = t.trim() || 'A blank page.'; $('ideaWhy').textContent = v.why;
  $('stamps').innerHTML = ''; void $('stamps').offsetWidth; $('stamps').innerHTML = v.pass ? '<span class="pass">Does not exist</span>' : '<span>Boring</span><span>And exists</span>';
};
if (road) { road.set(BODIES.hatch.map((h, i) => Math.max(0, Math.min(1, h * .8 + .16 * Math.sin(i * 1.1))))); road.turn(-1); road.car.setPlate('LA LA LA'); }
mode('tune'); fuel(); fromHash();
try { chaos = new Chaos(road); chaos.busy = () => busy || playing(); } catch (e) { console.warn('Grandpa could not make it', e); }
muteButton();
const gate = $('gate'); if (gate.showModal) gate.showModal(); else gate.setAttribute('open', '');
gate.oncancel = e => e.preventDefault(); gate.onclick = e => { if (!e.target.closest('button')) return; session('playback'); ac(); gate.close?.(); gate.removeAttribute('open'); chaos?.start(); };
if (navigator.connection?.saveData !== true) $('tabAuto').addEventListener('click', () => loadDetector().catch(() => {}), { once: true });
