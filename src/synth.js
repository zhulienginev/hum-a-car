// Everything audible is computed here, sample by sample. No audio files on this site.
import { N, midi2hz } from './dsp.js';
export const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const norm = (b, g = .85) => { let m = 1e-6; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= g / m; return b; };
export const contourAt = (c, u) => { const x = Math.max(0, Math.min(N - 1, u * N - .5)), i = Math.min(N - 2, Math.floor(x)); let t = x - i; t = t * t * (3 - 2 * t); return c[i] + (c[i + 1] - c[i]) * t; };

/* The engine sings the hum: the firing frequency follows the contour. Each firing is a
   pressure pulse through two exhaust resonances. Cylinders are slightly unequal, as in life. */
export function engine(contour, { fires = 2, rough = .3, seconds = 5, sr = 44100, seed = 7 } = {}) {
  const n = Math.floor(sr * seconds), out = new Float32Array(n), r = rng(seed);
  const cyl = Math.max(2, Math.round(fires * 2)), g = Array.from({ length: cyl }, () => 1 - r() * .3 * rough);
  let ph = 0, k = 0, age = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, lp = 0, nz = 0;
  const res = (f, q) => { const w = 2 * Math.PI * f / sr, p = Math.exp(-w / (2 * q)); return [2 * p * Math.cos(w), -p * p, 1 - p]; };
  const A = res(210, 1.6), B = res(620, 2.2);
  for (let i = 0; i < n; i++) {
    const u = i / n, f = midi2hz(contourAt(contour, u));
    ph += f / sr; age++;
    if (ph >= 1) { ph -= 1; k = (k + 1) % cyl; age = 0; }
    const T = sr / f, a = age / T;
    const pulse = g[k] * (Math.exp(-a * 7) - .143);
    nz += (r() * 2 - 1 - nz) * .35;
    const x = pulse + nz * Math.exp(-a * 5) * (.12 + .35 * rough) * g[k];
    const ya = A[0] * y1 + A[1] * y2 + A[2] * x; y2 = y1; y1 = ya;
    const yb = B[0] * z1 + B[1] * z2 + B[2] * x; z2 = z1; z1 = yb;
    lp += (x - lp) * .25;
    const env = Math.min(1, i / (sr * .06), (n - i) / (sr * .25));
    out[i] = Math.tanh((ya * 5 + yb * 4 + lp * .9) * 1.3) * env;
  }
  return norm(out, .8);
}

/* Borrowed hums, for people who sit in an open-plan office. */
const ode = [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, 62];
export const HUMS = {
  monday: { label: 'Monday morning', sub: 'one note, no hope', sec: 3.6, f: () => 98, amp: () => 1, breath: .05 },
  neeow: { label: 'Neeeeowwww', sub: 'age six, on a carpet', sec: 3.4, f: u => 205 + 190 * Math.exp(-(((u - .36) / .2) ** 2)) - 60 * u, amp: u => .35 + .65 * Math.exp(-(((u - .42) / .28) ** 2)), breath: .03 },
  ode: { label: 'Ode to Joy', sub: 'Beethoven, congested', sec: 5.6, f: u => midi2hz(ode[Math.min(15, Math.floor(u * 16))] - 12), amp: u => { const q = u * 16 % 1; return Math.min(1, q * 14, (1 - q) * 9 + .12); }, breath: .04 },
  whistle: { label: 'Whistle', sub: 'innocently, near a printer', sec: 3.4, f: u => 1180 + 260 * Math.sin(u * 7.5), amp: () => 1, pure: true, breath: .05 },
  grandpa: { label: 'Grandpa', sub: 'was not asked' },
  silence: { label: 'Say nothing', sub: 'a bold artistic choice', sec: 2.6, f: () => 100, amp: () => 0, breath: 0 },
};
export function hum(id, sr = 44100) {
  const h = HUMS[id], n = Math.floor(h.sec * sr), out = new Float32Array(n), r = rng(hash(id)); let ph = 0, nz = 0;
  const parts = h.pure ? [1, .02] : [1, .55, .3, .14, .08, .04];
  for (let i = 0; i < n; i++) {
    const u = i / n, f = h.f(u) * (1 + .006 * Math.sin(i / sr * 34)); ph += f / sr;
    let s = 0; for (let k = 0; k < parts.length; k++) if (f * (k + 1) < sr * .45) s += parts[k] * Math.sin(2 * Math.PI * ph * (k + 1));
    nz += (r() * 2 - 1 - nz) * .3;
    out[i] = (s * .3 + nz * h.breath) * h.amp(u) * Math.min(1, i / (sr * .04), (n - i) / (sr * .06));
  }
  return out;
}

/* Songs. Paint color picks the genre, the roofline is the melody, the chords are chosen to fit it. */
export const GENRES = {
  euro: { name: 'Eurodance', bpm: 138, kick: [0, 2, 4, 6], hat: [1, 3, 5, 7], clap: [2, 6], lead: 'saw', bass: 'off', minor: true },
  synth: { name: 'Synthwave', bpm: 104, kick: [0, 4], hat: [0, 1, 2, 3, 4, 5, 6, 7], clap: [2, 6], lead: 'saw', bass: 'eight', minor: true },
  corp: { name: 'Corporate uplifting', bpm: 116, kick: [0, 4], hat: [2, 6], clap: [2, 6], lead: 'pluck', bass: 'root', minor: false },
  doom: { name: 'Doom', bpm: 72, kick: [0, 3], hat: [0, 4], clap: [4], lead: 'fuzz', bass: 'root', minor: true },
  lofi: { name: 'Lo-fi beats to idle to', bpm: 82, kick: [0, 5], hat: [0, 2, 4, 6, 7], clap: [2, 6], lead: 'soft', bass: 'root', minor: true },
  ska: { name: 'Ska', bpm: 150, kick: [0, 4], hat: [1, 3, 5, 7], clap: [2, 6], lead: 'brass', bass: 'walk', minor: false },
  folk: { name: 'Folk dance', bpm: 126, kick: [0, 4], hat: [0, 2, 3, 4, 6, 7], clap: [3, 7], lead: 'reed', bass: 'eight', minor: false },
};
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], mod = (a, b) => ((a % b) + b) % b;
export function compose(contour, genre) {
  const G = GENRES[genre], scale = G.minor ? MIN : MAJ;
  let tonic = 0, best = -1;
  for (let k = 0; k < 12; k++) {
    let s = 0; contour.forEach((m, i) => { const p = mod(Math.round(m) - k, 12); s += scale.includes(p) ? 1 : 0; if (p === 0) s += (i === N - 1 ? 2 : .4); if (p === 7) s += .2; });
    if (s > best) { best = s; tonic = k; }
  }
  const snap = m => { let b = m, bd = 9; for (let q = Math.round(m) - 2; q <= Math.round(m) + 2; q++) if (scale.includes(mod(q - tonic, 12)) && Math.abs(q - m) < bd) { bd = Math.abs(q - m); b = q; } return b; };
  const steps = contour.map(snap), notes = [];
  steps.forEach((m, i) => { const l = notes[notes.length - 1]; if (l && l.m === m && l.len < (i % 8 < 4 ? 3 : 2) && i % 8) l.len++; else notes.push({ m, at: i, len: 1 }); });
  const triad = d => [0, 2, 4].map(x => scale[(d + x) % 7]);
  const chords = []; let prev = -1;
  for (let b = 0; b < 4; b++) {
    let bd = 0, bs = -1;
    for (const d of [0, 3, 4, 5, 2, 1]) { let s = 0; for (let i = 0; i < 8; i++) if (triad(d).includes(mod(steps[b * 8 + i] - tonic, 12))) s += i % 4 ? 1 : 2; if (d === prev) s -= 4; if (b === 0 && d === 0) s += 3; if (s > bs) { bs = s; bd = d; } }
    chords.push(bd); prev = bd;
  }
  return { genre, tonic, scale, steps, notes, chords, triad };
}
export function renderSong(contour, genre, { bpm, sr = 44100, seed = 1 } = {}) {
  const G = GENRES[genre], S = compose(contour, genre), r = rng(seed);
  bpm ||= G.bpm; const st = 60 / bpm / 2, bars = 9, n = Math.floor((bars * 8 * st + .6) * sr), L = new Float32Array(n), R = new Float32Array(n);
  const up = Math.max(0, Math.ceil((66 - contour.reduce((a, b) => a + b) / N) / 12)) * 12 - (contour[0] > 84 ? 12 : 0);
  const tone = (m, at, dur, amp, kind, pan = 0) => {
    const f = midi2hz(m), a = Math.floor(at * sr), len = Math.floor((dur + .18) * sr), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4); let p = 0, q = 0, lp = 0;
    for (let i = 0; i < len && a + i < n; i++) {
      const t = i / sr, vib = kind === 'reed' || kind === 'brass' ? 1 + .006 * Math.sin(t * 36) * Math.min(1, t * 6) : 1; p = (p + f * vib / sr) % 1; q = (q + f * 1.006 / sr) % 1;
      let x, k = .3, env = Math.min(1, t / .008) * (t > dur ? Math.max(0, 1 - (t - dur) / .18) : 1);
      if (kind === 'saw') { x = (p + q - 1); k = .28; }
      else if (kind === 'fuzz') { x = Math.tanh((p * 2 - 1) * 5 + (q * 2 - 1) * 3) * .7; k = .16; }
      else if (kind === 'pluck') { x = Math.sin(6.2832 * p) + .5 * Math.sin(12.566 * p) + .25 * Math.sin(25.13 * p); env *= Math.exp(-t * 7); k = .6; }
      else if (kind === 'soft') { x = Math.sin(6.2832 * p) + .25 * Math.sin(12.566 * p); env *= Math.exp(-t * 1.6); k = .3; }
      else if (kind === 'brass') { x = (p * 2 - 1) * .8; k = Math.min(.35, .05 + t * 4); }
      else if (kind === 'reed') { x = (p < .3 ? 1 : -.43) * .8; k = .3; }
      else if (kind === 'pad') { x = (p + q - 1) * .7; k = .07; env = Math.min(1, t / .09) * (t > dur ? Math.max(0, 1 - (t - dur) / .18) : 1); }
      else { x = p < .5 ? 1 : -1; k = .06; } // bass
      lp += (x - lp) * k; const y = lp * env * amp; L[a + i] += y * gl; R[a + i] += y * gr;
    }
  };
  const drum = (at, kind) => {
    const a = Math.floor(at * sr), len = Math.floor((kind === 'hat' ? .05 : .28) * sr); let ph = 0, pr = 0;
    for (let i = 0; i < len && a + i < n; i++) { const t = i / sr; let y;
      if (kind === 'kick') { ph += (48 + 110 * Math.exp(-t * 32)) / sr; y = Math.sin(6.2832 * ph) * Math.exp(-t * 13) * .85; }
      else { const w = r() * 2 - 1; const hp = w - pr; pr = w; y = kind === 'hat' ? hp * Math.exp(-t * 90) * .11 : (w * .5 + hp * .3) * Math.exp(-t * 20) * .42; }
      L[a + i] += y; R[a + i] += y; }
  };
  const cue = [];
  for (let pass = 0; pass < 2; pass++) {
    const T0 = (pass * 32) * st;
    for (const o of S.notes) { tone(o.m + up, T0 + o.at * st, o.len * st * .88, .34, G.lead, -.15); if (pass && G.lead !== 'pluck') tone(o.m + up + 12, T0 + o.at * st, o.len * st * .5, .07, 'soft', .4); cue.push({ t: T0 + o.at * st, d: o.len * st, i: o.at, len: o.len }); }
    for (let b = 0; b < 4; b++) {
      const t = T0 + b * 8 * st, tri = S.triad(S.chords[b]), root = 36 + mod(S.tonic + S.scale[S.chords[b]], 12);
      tri.forEach((x, i) => { const m = 60 + mod(S.tonic + x, 12); if (genre === 'ska') [1, 3, 5, 7].forEach(q => tone(m, t + q * st, st * .35, .16, 'saw', .35 - i * .35)); else tone(m, t, st * 7.6, pass ? .17 : .12, 'pad', .5 - i * .5); });
      const bs = { off: [1, 3, 5, 7], eight: [0, 1, 2, 3, 4, 5, 6, 7], root: [0, 4], walk: [0, 2, 4, 6] }[G.bass];
      bs.forEach((q, i) => tone(root + (G.bass === 'walk' ? [0, 4 - (G.minor ? 1 : 0), 7, 9][i] : 0), t + q * st, st * (G.bass === 'root' ? 3.4 : .8), .42, 'bass'));
      if (pass || b > 1) { G.kick.forEach(q => drum(t + q * st, 'kick')); G.hat.forEach(q => drum(t + q * st, 'hat')); }
      if (pass) G.clap.forEach(q => drum(t + q * st, 'clap'));
    }
  }
  const e = 64 * st; S.triad(0).forEach((x, i) => tone(60 + mod(S.tonic + x, 12), e, st * 5, .2, 'pad', .5 - i * .5)); tone(36 + S.tonic, e, st * 5, .42, 'bass'); drum(e, 'kick');
  let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] / m * 1.5) * .8; R[i] = Math.tanh(R[i] / m * 1.5) * .8; }
  return { L, R, sr, cue, bpm, seconds: n / sr, ...S };
}
