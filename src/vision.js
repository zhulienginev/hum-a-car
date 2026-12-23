// Object detection (CenterNet on COCO, in the browser) finds the car.
// Dynamic programming then traces its roof: the cheapest left-to-right path along strong edges.
import { N } from './dsp.js';
const LABELS = 'person,bicycle,car,motorcycle,airplane,bus,train,truck,boat,traffic light,fire hydrant,stop sign,parking meter,bench,bird,cat,dog,horse,sheep,cow,elephant,bear,zebra,giraffe,backpack,umbrella,handbag,tie,suitcase,frisbee,skis,snowboard,sports ball,kite,baseball bat,baseball glove,skateboard,surfboard,tennis racket,bottle,wine glass,cup,fork,knife,spoon,bowl,banana,apple,sandwich,orange,broccoli,carrot,hot dog,pizza,donut,cake,chair,couch,potted plant,bed,dining table,toilet,tv,laptop,mouse,remote,keyboard,cell phone,microwave,oven,toaster,sink,refrigerator,book,clock,vase,scissors,teddy bear,hair drier,toothbrush'.split(',');
export const VEHICLES = ['car', 'truck', 'bus', 'motorcycle', 'train', 'boat', 'airplane', 'bicycle'];
let tf, model, loading;
export const loadDetector = () => loading ||= (async () => {
  tf = await import('./tf.js');
  for (const b of ['webgl', 'cpu']) { try { if (await tf.setBackend(b)) { await tf.ready(); break; } } catch { /* next */ } }
  model = await tf.loadGraphModel(new URL('../model/centernet.json', import.meta.url).href);
})().catch(e => { loading = null; throw e; });

export async function detect(canvas) {
  await loadDetector();
  const out = tf.tidy(() => model.execute(tf.expandDims(tf.image.resizeBilinear(tf.cast(tf.browser.fromPixels(canvas), 'float32'), [512, 512]), 0), ['tower_0/detections']));
  const [rows] = await out.array(); out.dispose();
  const sx = canvas.width / 512, sy = canvas.height / 512;
  return rows.filter(r => r[4] > .3 && LABELS[r[5]]).map(r => ({ x: r[0] * sx, y: r[1] * sy, w: (r[2] - r[0]) * sx, h: (r[3] - r[1]) * sy, score: r[4], label: LABELS[r[5]] }));
}
export function pick(dets, W, H) {
  const val = d => d.score * Math.sqrt(d.w * d.h / (W * H)) * (['car', 'truck', 'bus'].includes(d.label) ? 2.5 : 1);
  const v = dets.filter(d => VEHICLES.includes(d.label)).sort((a, b) => val(b) - val(a))[0];
  return v || dets.sort((a, b) => val(b) - val(a))[0] || null;
}

export function traceRoof(img, box) {
  const { width: W, height: H, data: D } = img;
  const x0 = Math.max(1, Math.round(box.x)), x1 = Math.min(W - 2, Math.round(box.x + box.w));
  const y0 = Math.max(1, Math.round(box.y - box.h * .05)), y1 = Math.min(H - 2, Math.round(box.y + box.h * (box.depth || .66)));
  const w = x1 - x0 + 1, h = y1 - y0 + 1, E = new Float32Array(w * h), px = (x, y, c) => D[(y * W + x) * 4 + c];
  let mx = 1e-6;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    let g = 0;
    for (let c = 0; c < 3; c++) {
      const X = x + x0, Y = y + y0;
      const gy = px(X - 1, Y + 1, c) + 2 * px(X, Y + 1, c) + px(X + 1, Y + 1, c) - px(X - 1, Y - 1, c) - 2 * px(X, Y - 1, c) - px(X + 1, Y - 1, c);
      const gx = px(X + 1, Y - 1, c) + 2 * px(X + 1, Y, c) + px(X + 1, Y + 1, c) - px(X - 1, Y - 1, c) - 2 * px(X - 1, Y, c) - px(X - 1, Y + 1, c);
      g = Math.max(g, Math.hypot(gx, gy));
    }
    E[x * h + y] = g; mx = Math.max(mx, g);
  }
  // Cost: weak edges are expensive, so is being low, so is jumping. Steep windshields stay possible.
  const J = Math.max(3, Math.round(h * .05)), C = new Float32Array(w * h), P = new Int16Array(w * h), cap = mx * .45;
  const cost = (x, y) => 1 - Math.min(1, E[x * h + y] / cap) + .55 * y / h;
  for (let y = 0; y < h; y++) C[y] = cost(0, y);
  for (let x = 1; x < w; x++) for (let y = 0; y < h; y++) {
    let b = 1e9, bp = y;
    for (let k = -J; k <= J; k++) { const q = y + k; if (q < 0 || q >= h) continue; const v = C[(x - 1) * h + q] + Math.abs(k) / h * 2.2; if (v < b) { b = v; bp = q; } }
    C[x * h + y] = b + cost(x, y); P[x * h + y] = bp;
  }
  let y = 0; for (let q = 1; q < h; q++) if (C[(w - 1) * h + q] < C[(w - 1) * h + y]) y = q;
  const path = new Array(w); for (let x = w - 1; x >= 0; x--) { path[x] = [x + x0, y + y0]; y = P[x * h + y]; }
  return path;
}
// 32 columns, ignoring the outer edges where the bumpers fall away.
export function pathToRoof(path, { inset = .07, floor, ceil } = {}) {
  const a = path[0][0], L = path[path.length - 1][0] - a, ys = [];
  for (let i = 0; i < N; i++) {
    const u0 = inset + (1 - 2 * inset) * i / N, u1 = inset + (1 - 2 * inset) * (i + 1) / N;
    const s = path.filter(p => { const u = (p[0] - a) / L; return u >= u0 && u < u1; }).map(p => p[1]).sort((p, q) => p - q);
    ys.push(s.length ? s[s.length >> 1] : ys[ys.length - 1] ?? path[0][1]);
  }
  const top = ceil ?? Math.min(...ys), bot = floor ?? Math.max(...ys);
  return ys.map(y => Math.max(0, Math.min(1, (bot - y) / Math.max(4, bot - top))));
}
export function paint(img, box) {
  // Dominant paint: hue histogram over the middle of the box, weighted by saturation, with a grayscale fallback.
  const { width: W, data: D } = img, hist = new Float32Array(36); const lum = []; let sat = 0, n = 0;
  for (let y = Math.floor(box.y + box.h * .3); y < box.y + box.h * .75; y += 2) for (let x = Math.floor(box.x + box.w * .12); x < box.x + box.w * .88; x += 2) {
    const o = (y * W + x) * 4; if (o < 0 || o >= D.length) continue; const r = D[o] / 255, g = D[o + 1] / 255, b = D[o + 2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m; n++; if (y > box.y + box.h * .5) lum.push((r + g + b) / 3);
    if (c > .18 && M > .2) { let h = M === r ? (g - b) / c : M === g ? 2 + (b - r) / c : 4 + (r - g) / c; hist[Math.floor(((h * 60 + 360) % 360) / 10) % 36] += c; sat++; }
  }
  lum.sort((a, b) => a - b); const gray = lum[lum.length >> 1] || 0; if (sat / (n || 1) < .22) return gray < .27 ? { name: 'black', genre: 'doom', css: '#24272a' } : gray > .66 ? { name: 'white', genre: 'corp', css: '#eef0ee' } : { name: 'gray', genre: 'lofi', css: '#8d9497' };
  let k = 0; for (let i = 1; i < 36; i++) if (hist[i] > hist[k]) k = i; const h = k * 10 + 5;
  return h < 22 || h > 330 ? { name: 'red', genre: 'euro', css: '#c4262e' } : h < 72 ? { name: h < 40 ? 'orange' : 'yellow', genre: 'ska', css: h < 40 ? '#e07a1f' : '#f2b90f' } : h < 170 ? { name: 'green', genre: 'folk', css: '#2f7d4f' } : { name: h < 260 ? 'blue' : 'purple', genre: 'synth', css: h < 260 ? '#1f5fa8' : '#6b3f97' };
}
