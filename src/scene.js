import * as THREE from 'three';
import { Car, LEN } from './car.js';
import { rng } from './synth.js';
const SKY = '#bcd3da', FIELD = '#9fae7c', still = matchMedia('(prefers-reduced-motion: reduce)');

function lights(scene, shadows) {
  scene.add(new THREE.HemisphereLight('#eef6f8', '#8a8f6a', 1.9)); const s = new THREE.DirectionalLight('#fff4dc', 2.6); s.position.set(-4, 8, 6);
  if (shadows) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); s.shadow.bias = -.0006; s.shadow.normalBias = .03; }
  scene.add(s);
}

export class Road {
  constructor(canvas) {
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.NoToneMapping;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color(SKY); s.fog = new THREE.Fog(SKY, 22, 70); lights(s, true);
    this.cam = new THREE.PerspectiveCamera(32, 1, .1, 120);
    const flat = (w, h, c, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; s.add(m); return m; };
    flat(220, 160, FIELD, -.03, -40); flat(220, 8.6, '#4a4f50', 0, -1.3); flat(220, .13, '#f2f3ee', .008, 2.5); flat(220, .13, '#f2f3ee', .008, -5.1);
    this.moving = []; const R = rng(5);
    const add = (o, span, k = 1) => { o.userData.span = span; o.userData.k = k; this.moving.push(o); s.add(o); };
    const dash = new THREE.PlaneGeometry(1.7, .13), dm = new THREE.MeshStandardMaterial({ color: '#f2f3ee' });
    for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(dash, dm); d.rotation.x = -Math.PI / 2; d.position.set(i * 4.5 - 36, .009, -1.35); d.receiveShadow = true; add(d, 72); }
    const trunk = new THREE.MeshStandardMaterial({ color: '#6d5a45', flatShading: true }), greens = ['#5f7d4a', '#6f8c52', '#4f6f46'].map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 }));
    for (let i = 0; i < 26; i++) { const g = new THREE.Group(), h = 1.4 + R() * 1.8, a = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, 1, 6), trunk), b = new THREE.Mesh(R() > .45 ? new THREE.IcosahedronGeometry(h * .5, 0) : new THREE.ConeGeometry(h * .42, h * 1.5, 7), greens[i % 3]); a.position.y = .5; b.position.y = 1 + h * .4; b.rotation.y = R() * 6; g.add(a, b); g.position.set(i * 4 - 52 + R() * 3, 0, -8.5 - R() * 14); add(g, 104); }
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), greens[(i + 1) % 3].clone()); m.material.color.lerp(new THREE.Color(SKY), .45); m.scale.set(11 + R() * 8, 3 + R() * 4, 6); m.position.set(i * 15 - 68, -.8, -44); add(m, 135, .25); }
    const post = new THREE.MeshStandardMaterial({ color: '#f4f5f1' }), blk = new THREE.MeshStandardMaterial({ color: '#1c1e1f' });
    for (let i = 0; i < 8; i++) { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(.12, .9, .12), post), b = new THREE.Mesh(new THREE.BoxGeometry(.125, .16, .125), blk); p.position.y = .45; b.position.y = .72; g.add(p, b); g.position.set(i * 9 - 36, 0, -5.8); add(g, 72); }
    this.signs = [['BORING', 'exists'], ['ALSO BORING', 'also exists'], ['NO REFUNDS', 'on melodies']].map((t, i) => { const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f2f3ee'; x.fillRect(0, 0, 512, 256); x.fillStyle = ['#00593b', '#0b4aa2', '#00593b'][i]; x.fillRect(10, 10, 492, 236); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = '800 74px Overpass, sans-serif'; x.fillText(t[0], 36, 92, 440); x.font = '600 60px Overpass, sans-serif'; x.fillText(t[1], 36, 178, 440); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
      const b = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: tx, fog: true })); b.position.y = 2.7; g.add(b); for (const q of [-1.2, 1.2]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.2, 8), post); l.position.set(q, 1, -.06); g.add(l); } g.position.set(i * 34 - 20, 0, -7); add(g, 102); return g; });
    this.car = new Car(); s.add(this.car.group); this.target = [...this.car.roof]; this.shown = [...this.target]; this.speed = this.want = 5; this.dirS = 1; this.puffs = [];
    const pg = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: '#dfe3e2', transparent: true, opacity: 0, roughness: 1, depthWrite: false })); p.userData.life = 0; s.add(p); this.puffs.push(p); }
    this.smoke = 0; this.last = 0; this.on = true; this.t = 0; this.puffT = 0; this.resize();
    new ResizeObserver(() => { this.resize(); this.draw(); }).observe(canvas.parentElement);
    new IntersectionObserver(e => { this.on = e[0].isIntersecting; }).observe(canvas);
    const loop = ms => { requestAnimationFrame(loop); const dt = Math.min(.05, (ms - this.last) / 1000); this.last = ms; if (this.on && !this.frozen && !document.hidden) this.step(dt); }; requestAnimationFrame(loop);
  }
  resize() { const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.place(); }
  place() {
    const a = this.cam.aspect, narrow = this.canvas.parentElement.clientWidth < innerWidth * .99 || innerWidth <= 860, dist = narrow ? Math.max(6.4, 11.2 / a) : 10.2, d = this.dirS;
    // Keep the car clear of the sign: below it on phones, right of it on wide screens.
    this.cam.position.set(d * dist * .3, 1.9 + dist * .06, dist); this.cam.lookAt(0, narrow ? 1.15 : 1.35, 0);
    this.cam.clearViewOffset(); if (!narrow) { const w = this.canvas.parentElement.clientWidth, h = this.canvas.parentElement.clientHeight; this.cam.setViewOffset(w, h, -w * .19, 0, w, h); }
  }
  set(roof) { this.target = roof.slice(); }
  turn(d) { this.car.setDir(d); }
  step(dt) {
    this.t += dt; const k = 1 - Math.exp(-dt * 9); let ch = 0; this.shown = this.shown.map((v, i) => { const n = v + (this.target[i] - v) * k; ch += Math.abs(n - v); return n; }); if (ch > 1e-4) this.car.setRoof(this.shown);
    this.dirS += (this.car.dir - this.dirS) * (1 - Math.exp(-dt * 3)); this.speed += ((still.matches ? 0 : this.want) - this.speed) * (1 - Math.exp(-dt * 2.5));
    const dx = this.speed * dt * this.car.dir; this.car.spin(dx);
    for (const o of this.moving) { const { span, k: f } = o.userData; o.position.x -= dx * f; if (o.position.x < -span / 2) o.position.x += span; else if (o.position.x > span / 2) o.position.x -= span; }
    const shake = still.matches ? 0 : 1; this.car.group.position.y = shake * Math.sin(this.t * 11) * .006 * (1 + this.smoke * 3); this.car.group.rotation.z = shake * Math.sin(this.t * 2.1) * .006;
    if (this.donut) { const q = this.donut * (1 - Math.exp(-dt * 6)); this.donut -= q; this.yaw = (this.yaw || 0) + (still.matches ? q * .1 : q); if (Math.abs(this.donut) < .001) this.donut = 0; } else if (this.yaw) { const T = Math.PI * 2, r = this.yaw - Math.round(this.yaw / T) * T; this.yaw = Math.abs(r) < .002 ? 0 : r * Math.exp(-dt * 3.5); }
    this.car.group.rotation.y = this.yaw || 0;
    this.puffT += dt * ((this.smoke + Math.min(1, Math.abs(this.donut || 0))) * 16); if (this.puffT > 1) { this.puffT = 0; const p = this.puffs.find(q => q.userData.life <= 0); if (p) { p.userData.life = 1; p.position.set(-this.car.dir * (LEN / 2 + .15), .3, .5); p.userData.v = [.3 + Math.random() * .4, .35 + Math.random() * .3]; } }
    for (const p of this.puffs) { const u = p.userData; if (u.life > 0) { u.life -= dt * 1.1; p.position.x -= this.car.dir * (u.v[0] + this.speed * .3) * dt; p.position.y += u.v[1] * dt; p.scale.setScalar(.06 + (1 - u.life) * .3); p.material.opacity = Math.max(0, u.life * .6); } else p.material.opacity = 0; }
    this.place(); this.draw();
  }
  draw() { this.r.render(this.s, this.cam); }
}

/* Studio: a flat side view, used for sample photos and for feeding a hummed car back into the camera. */
export function studio(roof, color, plate, W = 960, H = 540) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.toneMapping = THREE.NoToneMapping;
  const s = new THREE.Scene(); s.background = new THREE.Color('#cfdde0'); lights(s, false); const vw = 5.6, vh = vw * H / W, cam = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh - .45, -.45, .1, 50); cam.position.set(0, 0, 20);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 3), new THREE.MeshBasicMaterial({ color: '#7d8380' })); g.position.set(0, -1.4, -5); s.add(g);
  const car = new Car(color); car.setPlate(plate); car.setRoof(roof); s.add(car.group); r.render(s, cam);
  const out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d').drawImage(cv, 0, 0); r.dispose(); r.forceContextLoss();
  const px = W / vw, X = x => (x + vw / 2) * px, Y = y => (vh - .45 - y) * px;
  return { canvas: out, box: { x: X(-LEN / 2), y: Y(2.02), w: LEN * px, h: 2.02 * px }, scale: { floor: Y(.86 + .012), ceil: Y(1.98 + .012) } };
}
