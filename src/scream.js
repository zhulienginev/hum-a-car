// Grandpa, synthesized from first principles: a glottal pulse with a grievance, four formants and a loose denture.
import { rng } from './synth.js';
const V = { a: [780, 1250, 2650, 3500], e: [560, 1850, 2550, 3500], o: [500, 880, 2500, 3400], u: [360, 820, 2350, 3300], y: [320, 2150, 2900, 3600] };
const SHAPES = {
  hey: { v: ['e', 'e', 'a', 'a', 'y'], p: [230, 420, 470, 400, 260], sec: 1.35 },
  aaah: { v: ['a', 'a', 'a', 'a', 'a'], p: [190, 440, 520, 480, 250], sec: 1.7 },
  oooy: { v: ['o', 'o', 'a', 'o', 'y'], p: [180, 300, 430, 390, 300], sec: 1.3 },
  noooo: { v: ['u', 'o', 'o', 'o', 'u'], p: [260, 450, 410, 350, 170], sec: 1.7 },
  eeeh: { v: ['y', 'e', 'e', 'a', 'e'], p: [300, 510, 460, 430, 220], sec: 1.2 },
};
export const SCREAMS = Object.keys(SHAPES);
export function scream(kind, seed = 1, sr = 44100) {
  const S = SHAPES[kind], r = rng(seed), size = .93 + r() * .16, key = .86 + r() * .3, n = Math.floor(S.sec * (.9 + r() * .3) * sr), out = new Float32Array(n), at = (a, u) => { const x = Math.min(3.999, u * 4), i = Math.floor(x), t = x - i; return a[i] + (a[i + 1] - a[i]) * t; };
  const st = Array.from({ length: 4 }, () => [0, 0]), bw = [110, 140, 200, 260], amp = [1, .75, .5, .3]; let ph = 0, jit = 0, crack = 0, k = 0, sh = 1, nz = 0, env2 = 0; const tremor = 6.5 + r() * 2.5;
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / sr; if (i % 480 === 0) { jit += (r() - .5 - jit) * .5; if (r() < .035 && u > .2) crack = .05 + r() * .06; }
    crack = Math.max(0, crack - 1 / sr); const f = at(S.p, u) * key * (1 + jit * .07 + .035 * Math.sin(6.283 * tremor * t)) * (crack > 0 ? 1.5 : 1);
    ph += f / sr; if (ph >= 1) { ph -= 1; k++; sh = 1 - r() * .3 - (k % 2 ? .22 : 0); }
    const g = ph < .55 ? Math.sin(Math.PI * ph / .55) ** 2 * (1 - .4 * ph) - .32 : -.32 + (ph - .55) * .1; nz += (r() * 2 - 1 - nz) * .6;
    const x = (g * sh + nz * (.22 + (crack > 0 ? .3 : 0))) * 1.0; let y = 0;
    for (let j = 0; j < 4; j++) { const F = at(S.v.map(c => V[c][j]), u) * size, w = 6.2832 * F / sr, p = Math.exp(-Math.PI * bw[j] / sr), z = st[j], q = 2 * p * Math.cos(w) * z[0] - p * p * z[1] + x * (1 - p) * 2.2; z[1] = z[0]; z[0] = q; y += q * amp[j] * (j % 2 ? -1 : 1); }
    const env = Math.min(1, t / .035) * Math.min(1, (n - i) / (sr * .16)); env2 = Math.tanh(y * 3.2) * env; out[i] = env2;
  }
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) out[i] *= .8 / m; return out;
}
export function screech(seed = 1, sr = 44100) {
  const r = rng(seed), n = Math.floor((.7 + r() * .5) * sr), out = new Float32Array(n), f0 = 820 + r() * 380; let a = 0, b = 0, z1 = 0, z2 = 0, w = 0;
  for (let i = 0; i < n; i++) { const u = i / n; if (i % 300 === 0) w += (r() - .5 - w) * .4; const f = f0 * (1 + .12 * w - .22 * u); a = (a + f / sr) % 1; b = (b + f * 1.53 / sr) % 1; const x = (a - .5) + .6 * (b - .5) + (r() - .5) * 1.4, c = 2 * Math.cos(6.2832 * f * 1.6 / sr) * .97, y = c * z1 - .941 * z2 + x * .06; z2 = z1; z1 = y; out[i] = Math.tanh(y * 1.6) * .5 * Math.min(1, u * 14) * (1 - u) ** .7; }
  return out;
}
