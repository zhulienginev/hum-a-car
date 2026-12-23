// A car body lofted along a melody.
import * as THREE from 'three';
import { N } from './dsp.js';
export const LEN = 4.5, INSET = .07, Y0 = .86, Y1 = 1.98, M = 72;
const BELT = 1.0, col = new THREE.Color();
const ease = t => t * t * (3 - 2 * t);
export function topAt(roof, u) { // u 0..1 along the car
  const v = (u - INSET) / (1 - 2 * INSET), x = Math.max(0, Math.min(N - 1, v * N - .5)), i = Math.min(N - 2, Math.floor(x));
  let h = Y0 + (Y1 - Y0) * (roof[i] + (roof[i + 1] - roof[i]) * (x - i));
  const e = u < INSET ? 1 - u / INSET : u > 1 - INSET ? 1 - (1 - u) / INSET : 0;
  return h + (Math.min(h, .7) - h) * ease(e) * (h > 1.3 ? .28 : .55);
}
const makeTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c, t]; };

export class Car {
  constructor(color = '#f2b90f') {
    this.group = new THREE.Group(); this.color = new THREE.Color(color); this.dir = 1; this.wheelR = .36;
    const tris = (M - 1) * 24 + 40; this.pos = new Float32Array(tris * 9); this.colr = new Float32Array(tris * 9);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(this.colr, 3));
    this.body = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .42, metalness: .08, side: THREE.DoubleSide }));
    this.body.castShadow = true; this.body.frustumCulled = false; this.group.add(this.body);
    const black = new THREE.MeshStandardMaterial({ color: '#17191a', roughness: .9 }), rim = new THREE.MeshStandardMaterial({ color: '#d5d9d8', roughness: .35, metalness: .5 }), arch = new THREE.MeshBasicMaterial({ color: '#0f1112', side: THREE.DoubleSide });
    this.wheels = []; this.arches = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const w = new THREE.Group(), tire = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .24, 28), black), hub = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .26, 5), rim);
      tire.rotation.x = hub.rotation.x = Math.PI / 2; tire.castShadow = true; w.add(tire, hub); w.userData = { x, z }; this.wheels.push(w); this.group.add(w);
      const a = new THREE.Mesh(new THREE.CircleGeometry(1, 28, 0, Math.PI), arch); a.userData = { x, z }; this.arches.push(a); this.group.add(a);
    }
    const lamp = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .3 });
    this.lampF = lamp('#fff3c4'); this.lampR = lamp('#d3131f'); this.lamps = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.1, .15, .34), this.lampF); l.userData = { x, z }; this.lamps.push(l); this.group.add(l); }
    const [pc, pt] = makeTex(512, 112); this.pc = pc; this.pt = pt; this.plates = [-1, 1].map(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .135), new THREE.MeshBasicMaterial({ map: pt })); p.rotation.y = s * Math.PI / 2; p.userData.s = s; this.group.add(p); return p; });
    this.exhaust = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .3, 10), rim); this.exhaust.rotation.z = Math.PI / 2; this.group.add(this.exhaust);
    this.head = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), new THREE.MeshStandardMaterial({ color: '#d3131f', emissive: '#d3131f', emissiveIntensity: .5 })); this.head.visible = false; this.group.add(this.head);
    this.setPlate('HUM 00 00'); this.roof = Array(N).fill(.2); this.setRoof(this.roof); this.setDir(1);
  }
  setPlate(s) {
    this.plateText = s; const g = this.pc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#0b4aa2'; g.fillRect(0, 0, 52, 112);
    g.fillStyle = '#111'; g.font = '800 84px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 284, 62, 430); g.lineWidth = 6; g.strokeStyle = '#111'; g.strokeRect(3, 3, 506, 106); this.pt.needsUpdate = true;
  }
  setColor(c) { this.color.set(c); this.setRoof(this.roof); }
  setDir(d) {
    this.dir = d; this.lamps.forEach(l => { l.material = l.userData.x === d ? this.lampF : this.lampR; l.position.set(l.userData.x * (LEN / 2 - .015), .62, l.userData.z * .6); });
    this.plates.forEach(p => p.position.set(p.userData.s * (LEN / 2 + .012), .47, 0)); this.exhaust.position.set(-d * (LEN / 2), .27, .5);
  }
  setRoof(roof) {
    this.roof = roof; const P = this.pos, C = this.colr; let o = 0;
    const W = .92, body = this.color, glass = [.075, .115, .135], sill = [body.r * .5, body.g * .5, body.b * .5], bc = [body.r, body.g, body.b];
    const tri = (a, b, c, k) => { for (const p of [a, b, c]) { P[o] = p[0]; P[o + 1] = p[1]; P[o + 2] = p[2]; C[o] = k[0]; C[o + 1] = k[1]; C[o + 2] = k[2]; o += 3; } };
    const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
    const S = [];
    for (let i = 0; i < M; i++) {
      const u = i / (M - 1), x = (u - .5) * LEN, e = Math.abs(u * 2 - 1), w = W * (1 - .13 * e ** 5), top = topAt(roof, u);
      const belt = Math.min(top - .07, BELT + .02), tall = Math.max(0, top - BELT - .05), rw = w * (.96 - .2 * Math.min(1, tall / .75));
      S.push({ x, top, belt, w, p: [[x, .3, w * .88], [x, .4, w * .985], [x, .72, w], [x, belt, w * .965], [x, top - .05, rw], [x, top, rw - .1]] });
    }
    for (let i = 0; i < M - 1; i++) {
      const a = S[i], b = S[i + 1], mid = (a.top + b.top) / 2, slope = Math.abs(b.top - a.top) / (b.x - a.x), high = Math.min(a.top, b.top) > BELT + .24;
      const pillar = i % 13 === 6 || i < 5 || i > M - 7, shield = slope > .5 && mid > BELT + .12;
      for (const s of [1, -1]) {
        const f = p => [p[0], p[1], p[2] * s];
        for (let k = 0; k < 5; k++) quad(f(a.p[k]), f(b.p[k]), f(b.p[k + 1]), f(a.p[k + 1]), k === 0 ? sill : k === 3 && high && !pillar ? glass : k === 4 && shield ? bc : bc);
        quad(f(a.p[5]), f(b.p[5]), [b.x, b.top + .012, 0], [a.x, a.top + .012, 0], shield ? glass : bc);
      }
    }
    for (const q of [S[0], S[M - 1]]) { for (let k = 0; k < 5; k++) { const [a, b] = [q.p[k], q.p[k + 1]]; const tall = k === 3 && q.top > BELT + .3; quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], [a[0], a[1], -a[2]], k === 0 ? sill : tall ? glass : bc); } }
    this.geo.setDrawRange(0, o / 3); this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true; this.geo.computeVertexNormals();
    const r = this.wheelR; this.wheels.forEach(w => { w.position.set(w.userData.x * LEN * .3, r, w.userData.z * .82); w.scale.set(r, r, 1); });
    this.arches.forEach(a => { a.position.set(a.userData.x * LEN * .3, r - .06, a.userData.z * .932); a.scale.setScalar(r * 1.24); });
  }
  playhead(u) { this.head.visible = u != null; if (u != null) { const q = INSET + (1 - 2 * INSET) * u; this.head.position.set((q - .5) * LEN, topAt(this.roof, q) + .13, 0); } }
  spin(d) { this.wheels.forEach(w => { w.rotation.z -= d / this.wheelR; }); }
}
