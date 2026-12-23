// Pitch tracking. YIN (de Cheveigne & Kawahara, 2002) at 16 kHz, one frame at a time,
// so the live microphone and the borrowed hums go through exactly the same code.
export const SR = 16000, WIN = 1024;
const TAU_MIN = 5, TAU_MAX = 400, W = WIN - TAU_MAX;
const d = new Float32Array(TAU_MAX + 1);

export function analyzeFrame(x) {
  let e = 0, zc = 0;
  for (let i = 0; i < WIN; i++) { e += x[i] * x[i]; if (i && (x[i] >= 0) !== (x[i - 1] >= 0)) zc++; }
  const rms = Math.sqrt(e / WIN);
  const out = { rms, f0: 0, ap: 1, zcr: zc / WIN * SR / 2 };
  if (rms < 0.004) return out;
  let sum = 0; d[0] = 1;
  for (let t = 1; t <= TAU_MAX; t++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const v = x[i] - x[i + t]; s += v * v; }
    sum += s; d[t] = sum > 0 ? s * t / sum : 1;
  }
  let best = -1;
  for (let t = TAU_MIN; t < TAU_MAX; t++) {
    if (d[t] < 0.15) { while (t + 1 < TAU_MAX && d[t + 1] < d[t]) t++; best = t; break; }
  }
  if (best < 0) {
    let m = 0.4;
    for (let t = TAU_MIN; t < TAU_MAX; t++) if (d[t] < m) { m = d[t]; best = t; }
  }
  if (best < 1) return out;
  const a = d[best - 1], b = d[best], c = d[best + 1], den = a - 2 * b + c;
  const tau = best + (Math.abs(den) > 1e-9 ? 0.5 * (a - c) / den : 0);
  out.f0 = SR / tau; out.ap = Math.max(0, b);
  return out;
}

// Box-filter decimation from the hardware rate down to 16 kHz.
export function toFrame(src, srcRate, end = src.length) {
  const r = srcRate / SR, out = new Float32Array(WIN), start = end - WIN * r;
  for (let i = 0; i < WIN; i++) {
    let a = Math.max(0, Math.floor(start + i * r)), b = Math.max(a + 1, Math.floor(start + (i + 1) * r)), s = 0, n = 0;
    for (; a < b && a < src.length; a++) { s += src[a]; n++; }
    out[i] = n ? s / n : 0;
  }
  return out;
}

export function framesOf(buf, rate, hop = 0.016) {
  const out = [], need = WIN * rate / SR;
  for (let e = need; e <= buf.length; e += hop * rate) out.push({ t: e / rate, ...analyzeFrame(toFrame(buf, rate, Math.floor(e))) });
  return out;
}

export const hz2midi = f => 69 + 12 * Math.log2(f / 440);
export const midi2hz = m => 440 * 2 ** ((m - 69) / 12);
export const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

export const N = 32; // notes per hum, columns per roof

export function summarize(frames) {
  const peak = Math.max(0, ...frames.map(f => f.rms)), gate = Math.max(0.006, peak * 0.12);
  let v = frames.filter(f => f.f0 && f.ap < 0.3 && f.rms > gate);
  const loud = frames.filter(f => f.rms > gate).length;
  if (v.length < 8) return { silent: loud < 12, noisy: loud >= 12, voiced: v.length, frames: frames.length };
  let m = v.map(f => hz2midi(f.f0));
  // Octave slips: fold anything a clean octave off its neighborhood back in, then median-filter.
  m = m.map((x, i) => { const c = median(m.slice(Math.max(0, i - 9), i + 10)); return Math.abs(Math.abs(x - c) - 12) < 1.5 ? x + Math.sign(c - x) * 12 : x; });
  m = m.map((_, i) => median(m.slice(Math.max(0, i - 2), i + 3)));
  const lo = pct(m, 0.04), hi = pct(m, 0.96);
  const t0 = v[0].t, t1 = v[v.length - 1].t, contour = [];
  for (let k = 0; k < N; k++) {
    const a = t0 + (t1 - t0) * k / N, b = t0 + (t1 - t0) * (k + 1) / N;
    const inside = m.filter((_, i) => v[i].t >= a && v[i].t < b);
    let val;
    if (inside.length) val = median(inside);
    else { let bi = 0, bd = 1e9; v.forEach((f, i) => { const q = Math.abs(f.t - (a + b) / 2); if (q < bd) { bd = q; bi = i; } }); val = m[bi]; }
    contour.push(Math.min(hi, Math.max(lo, val)));
  }
  let gaps = 0; for (let i = 1; i < v.length; i++) if (v[i].t - v[i - 1].t > 0.09) gaps++;
  const f0 = midi2hz(median(m));
  const ap = v.reduce((s, f) => s + f.ap, 0) / v.length;
  const rmsV = v.map(f => f.rms), mr = rmsV.reduce((a, b) => a + b) / rmsV.length;
  const wob = Math.sqrt(rmsV.reduce((s, r) => s + (r - mr) ** 2, 0) / rmsV.length) / mr;
  const bright = median(v.map(f => f.zcr / f.f0));
  return {
    silent: false, noisy: v.length / Math.max(1, loud) < 0.35, f0, lo, hi, range: hi - lo, contour, gaps,
    rough: Math.min(1, ap * 3.2 + wob * 0.35 + gaps * 0.05), bright, seconds: t1 - t0, voiced: v.length, frames: frames.length,
  };
}
