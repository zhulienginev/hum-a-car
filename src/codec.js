// The codec. A tune is stored as a car: 32 notes become 32 roof heights.
// The license plate carries the key and the range, because a roof has no key.
import { N } from './dsp.js';
const MIN_RANGE = 7; // semitones. A flat hum stays flat, which makes a van.
export const encode = contour => {
  const hi = Math.max(...contour), lo = Math.min(...contour), span = Math.max(MIN_RANGE, hi - lo);
  return { roof: contour.map(c => 1 - (hi - c) / span), plate: { hi: Math.round(hi), span: Math.round(span * 10) / 10 } };
};
export const decode = (roof, plate) => roof.map(h => plate.hi - (1 - h) * plate.span);
export const plateText = p => `HUM ${String(p.hi).padStart(2, '0')} ${String(Math.round(p.span)).padStart(2, '0')}`;
const A = '0123456789abcdefghijklmnopqrstuvwxyz';
export const pack = roof => roof.map(h => A[Math.round(Math.max(0, Math.min(1, h)) * 35)]).join('');
export const unpack = s => /^[0-9a-z]{32}$/.test(s) ? [...s].map(c => A.indexOf(c) / 35) : null;
export const bits = span => Math.round(N * Math.log2(span + 1));
export const profile = pts => Array.from({ length: N }, (_, i) => {
  const x = i / (N - 1); let k = 0; while (k < pts.length - 2 && x > pts[k + 1][0]) k++;
  const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
  return y0 + (y1 - y0) * t * t * (3 - 2 * t);
});
