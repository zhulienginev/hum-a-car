// What happens when you scroll.
import * as THREE from 'three';
import { Grandpa, KINDS } from './grandpa.js';
import { Car, LEN } from './car.js';
import { BODIES } from './garage.js';
import { scream, screech, SCREAMS } from './scream.js';
import { rng } from './synth.js';
import { blast, muted, setMuted } from './audio.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
const FIRST = ['biker', 'aaah', 'WHO SAID YOU COULD SCROLL?!', 'Who said you could scroll?!'];
// kind, scream, on screen, spoken
const LINES = [
  ['biker', 'hey', 'BORING! AND IT EXISTS!', 'Boring! And it exists!'],
  ['straw', 'oooy', 'IN MY DAY WE HUMMED AT THE CAR AND IT STARTED!', 'In my day we hummed at the car, and it started!'],
  ['biker', 'noooo', 'YOU WENT TO UNIVERSITY FOR THIS?!', 'You went to university for this?!'],
  ['baba', 'eeeh', 'HE COULD HAVE BEEN A DENTIST!', 'He could have been a dentist!'],
  ['biker', 'aaah', 'A SUPERCOMPUTER! AND YOU MAKE IT DO CARS!', 'A supercomputer! And you make it do cars!'],
  ['straw', 'hey', 'I PLOWED A FIELD WITH LESS HORSEPOWER THAN THIS WEBSITE!', 'I plowed a field with less horsepower than this website!'],
  ['biker', 'eeeh', 'THE CLOUD?! I SEE ONE CLOUD! IT IS RAINING!', 'The cloud?! I see one cloud! It is raining!'],
  ['baba', 'oooy', 'NOBODY ASKED! EAT SOMETHING!', 'Nobody asked! Eat something!'],
  ['specs', 'noooo', 'IS THIS WHAT THEY PAY YOU FOR?!', 'Is this what they pay you for?!'],
  ['biker', 'hey', 'SLOW DOWN! YOU SCROLL LIKE YOU PARK!', 'Slow down! You scroll like you park!'],
  ['straw', 'aaah', 'THREE CYLINDERS AND NO CHARACTER! THE CAR IS ALSO BAD!', 'Three cylinders and no character! The car is also bad!'],
  ['specs', 'oooy', 'MY PENSION PAID FOR THIS ROAD!', 'My pension paid for this road!'],
];
const UP = ['biker', 'eeeh', 'NOW HE GOES BACK UP! MAKE UP YOUR MIND!', 'Now he goes back up! Make up your mind!'];
const FAST = ['biker', 'aaah', 'READ IT! SOMEBODY WASTED AN EVENING ON THIS!', 'Read it! Somebody wasted an evening on this!'];
const END = ['biker', 'noooo', 'THAT’S IT?! THAT’S THE WHOLE THING?!', 'That’s it? That’s the whole thing?!'];
const HECKLE = [['biker', 'MY HUM WAS BETTER IN 1961.'], ['specs', 'THAT IS NOT A CAR. THAT IS A CRY FOR HELP.'], ['straw', 'I HAVE HEARD GOATS IN TUNE. THIS IS NOT THAT.'], ['baba', 'VERY NICE. NOW GET A HAIRCUT.'], ['specs', 'AND WHO WILL PARK IT? ME?']];
const PEEK = ['biker', 'FINISHED ALREADY?'];

let voice; const findVoice = () => { const v = (window.speechSynthesis?.getVoices() || []).filter(x => /^en/i.test(x.lang)); voice = v.find(x => /grandpa/i.test(x.name)) || v.find(x => /ralph|fred|daniel|arthur|uk english male|david|mark|george|male/i.test(x.name) && !/female/i.test(x.name)) || v[0]; };
if (window.speechSynthesis) { findVoice(); speechSynthesis.addEventListener?.('voiceschanged', findVoice); }
const shout = (t, delay, soft) => setTimeout(() => { if (muted() || !window.speechSynthesis || !navigator.userActivation?.hasBeenActive) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); if (voice) u.voice = voice; u.lang = voice?.lang || 'en-US'; const own = /grandpa/i.test(voice?.name || ''); u.pitch = own ? 1 : .35; u.rate = soft ? .95 : 1.25; u.volume = 1; speechSynthesis.speak(u); }, delay);

export class Chaos {
  constructor(road) {
    this.road = road; this.list = []; this.cars = []; this.q = 0; this.trav = 0; this.next = 260; this.lastShow = -9; this.count = 0; this.busy = () => false; this.vel = 0; this.lastY = scrollY; this.auto = 0; this.idle = 0; this.on = false; this.bufs = {}; this.r = rng(Date.now() & 0xffff); this.fastDone = this.upDone = this.endDone = this.peeked = false; this.upTrav = 0;
    const cv = this.cv = $('chaos'); this.gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); this.gl.setPixelRatio(Math.min(1.75, devicePixelRatio)); this.gl.toneMapping = THREE.NoToneMapping;
    this.s = new THREE.Scene(); this.s.add(new THREE.HemisphereLight('#ffffff', '#a08b7a', 1.7)); const d = new THREE.DirectionalLight('#fff2dd', 2.5); d.position.set(-3, 5, 7); this.s.add(d); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 80); this.cam.position.z = 14;
    this.people = {}; for (const k of KINDS) for (const i of [0, 1]) { const g = new Grandpa(k); g.group.visible = false; this.s.add(g.group); (this.people[k] ||= []).push(g); }
    const cols = ['#c4262e', '#1f5fa8', '#f2b90f', '#2f7d4f', '#e07a1f'], bods = ['sedan', 'hatch', 'van', 'wedge', 'pickup']; for (let i = 0; i < 5; i++) { const c = new Car(cols[i]); c.setRoof(BODIES[bods[i]]); c.setPlate(['BORING', 'EXISTS', 'WHY', 'REGRET', 'MONDAY'][i]); c.group.visible = false; c.group.traverse(m => { m.frustumCulled = false; }); this.s.add(c.group); this.cars.push({ c, live: false }); }
    const size = () => { this.gl.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); this.vh = 2 * 14 * Math.tan(15 * Math.PI / 180); this.vw = this.vh * this.cam.aspect; }; size(); addEventListener('resize', size);
    // Upload everybody while the visitor is reading the consent form, so the first scream does not stutter.
    const all = [...Object.values(this.people).flat().map(p => p.group), ...this.cars.map(o => o.c.group)]; for (const g of all) g.visible = true; this.gl.render(this.s, this.cam); for (const g of all) g.visible = false; this.gl.clear(); this.slow = 0;
    addEventListener('scroll', () => this.scrolled(), { passive: true }); for (const e of ['pointerdown', 'keydown', 'touchmove', 'wheel']) addEventListener(e, () => { this.idle = 0; }, { passive: true });
    let last = 0; const loop = ms => { requestAnimationFrame(loop); const dt = Math.min(.05, (ms - last) / 1000); last = ms; this.step(dt); }; requestAnimationFrame(loop);
  }
  // Scrolling caused by the site itself is not the visitor's fault. Grandpa is fair.
  excuse(ms = 1300) { this.auto = performance.now() + ms; }
  start() { this.on = true; this.lastY = scrollY; for (const [i, k] of SCREAMS.entries()) setTimeout(() => { this.bufs[k] = scream(k, 11 + i * 7); }, 60 + i * 60); setTimeout(() => { this.sk = [screech(3), screech(8)]; }, 420); }
  scrolled() {
    const y = scrollY, d = y - this.lastY; this.lastY = y; if (!this.on) return; const now = performance.now(); if (now < this.auto) return; this.idle = 0; this.vel = Math.min(1, this.vel + Math.abs(d) / 700);
    if (this.road) this.road.donut = (this.road.donut || 0) + d * .012; if (this.busy()) return; this.trav += Math.abs(d); this.upTrav = d < 0 ? this.upTrav - d : 0; const T = now / 1000, max = document.documentElement.scrollHeight - innerHeight;
    if (Math.abs(d) > 2 && this.vel > .22) this.car();
    if (T - this.lastShow < 2.4) return;
    if (!this.count && this.trav > 220) return this.big(FIRST, 'lunge');
    if (!this.count) return;
    if (!this.upDone && this.upTrav > 380) { this.upDone = true; return this.big(UP, 'top'); }
    if (!this.fastDone && this.vel > .95 && this.count > 2) { this.fastDone = true; return this.big(FAST, 'lunge'); }
    if (this.trav > this.next) { const l = LINES[this.q++ % LINES.length]; this.big(l, ['left', 'right', 'top', 'right', 'lunge', 'left'][this.q % 6]); }
  }
  big(l, from) { const [kind, sc, text, say] = l; this.count++; this.lastShow = performance.now() / 1000; this.next = this.trav + 290 + this.r() * 190; this.enter({ kind, from, dur: 2.7, loud: 1 }); const b = this.bufs[sc]; if (b) blast(b, .95, .92 + this.r() * .2); shout(say, 620); this.yell(text, from, 2700); this.quake(); this.car(true); if (this.count > 1) this.whack(); }
  enter(o) { const p = this.people[o.kind].find(g => !g.group.visible) || this.people[o.kind][0]; this.list = this.list.filter(x => x.p !== p); p.group.visible = true; this.list.push({ t: 0, ...o, p, seed: this.r() * 9 }); }
  heckle() { const [kind, text] = HECKLE[this.hk = ((this.hk ?? -1) + 1) % HECKLE.length], from = this.hk % 2 ? 'left' : 'right'; this.lastShow = performance.now() / 1000 + 1.2; this.enter({ kind, from, dur: 3, loud: .25, small: true }); this.yell(text, from, 3000, true); shout(text[0] + text.slice(1).toLowerCase(), 250, true); }
  finale() {
    this.lastShow = performance.now() / 1000 + 5; KINDS.forEach((kind, i) => setTimeout(() => { this.enter({ kind, from: 'choir', slot: i, dur: 5.2 - i * .28, loud: 1, teeth: i === 1 || i === 0 }); const b = this.bufs[['aaah', 'noooo', 'oooy', 'eeeh'][i]]; if (b) blast(b, .62, [1, .8, 1.25, 1.5][i]); }, i * 280)); setTimeout(() => { const b = this.bufs.noooo; if (b) blast(b, .7, .7); this.quake(); }, 2300);
    this.yell(END[2], 'choir', 5200); shout(END[3], 1500); this.quake(); for (let i = 0; i < 5; i++) setTimeout(() => this.car(true), i * 330); for (let i = 0; i < 6; i++) setTimeout(() => this.whack(), i * 200); document.body.classList.add('wrecked');
  }
  yell(text, from, ms, soft) { const y = $('yell'); clearTimeout(this.yt); y.className = ''; void y.offsetWidth; y.textContent = text; y.className = `on ${from}${soft ? ' soft' : ''}`; this.yt = setTimeout(() => { y.className = ''; }, ms - 250); }
  quake() { if (calm.matches) return; const m = document.querySelector('main'); m.classList.remove('quake'); void m.offsetWidth; m.classList.add('quake'); setTimeout(() => m.classList.remove('quake'), 700); navigator.vibrate?.([90, 40, 160]); }
  whack() { const els = [...document.querySelectorAll('.big-sign,.prose h2,.form-paper,.how li,.how>h2,.ticket h2')].filter(e => { const b = e.getBoundingClientRect(); return !e.dataset.w && b.bottom > 0 && b.top < innerHeight; }); const e = els[Math.floor(this.r() * els.length)]; if (e) { e.dataset.w = 1; e.classList.add('whacked'); e.style.setProperty('--w', `${(this.r() < .5 ? -1 : 1) * (2 + this.r() * 3.5)}deg`); } }
  car(force) { const T = performance.now() / 1000; if (!force && T - (this.lc || 0) < .5) return; const o = this.cars.find(x => !x.live); if (!o) return; this.lc = T; const d = this.r() < .5 ? -1 : 1; o.live = true; o.t = 0; o.d = d; o.k = (this.vw < 7 ? .42 : .62) * (.8 + this.r() * .5); o.y = (this.r() - .62) * this.vh * .62; o.sp = (this.vw + 6) / (1.35 + this.r() * .7); o.x = -d * (this.vw / 2 + 2.4); o.w = (6 + this.r() * 7) * (this.r() < .5 ? -1 : 1); o.a = this.r() * 6; o.tilt = .42 + this.r() * .3; o.c.group.visible = true; o.c.group.scale.setScalar(o.k); if (this.sk && T - (this.ls || 0) > .7) { this.ls = T; blast(this.sk[this.r() < .5 ? 0 : 1], .26, .85 + this.r() * .4); } }
  step(dt) {
    this.vel *= Math.exp(-dt * 2.6); if (this.on && !document.hidden) { this.idle += dt; if (this.count && !this.endDone && !this.busy() && scrollY > document.documentElement.scrollHeight - innerHeight - 40 && performance.now() / 1000 - this.lastShow > 1.9) { this.endDone = true; this.finale(); } if (this.idle > 14 && !this.peeked && !this.busy() && !this.list.length) { this.peeked = true; this.enter({ kind: PEEK[0], from: 'peek', dur: 4.2, loud: .12, small: true }); this.yell(PEEK[1], 'left', 4200, true); shout('Finished already?', 1300, true); } }
    const active = this.list.length || this.cars.some(c => c.live); if (!active) { if (this.dirty) { this.gl.clear(); this.dirty = false; this.cv.style.visibility = 'hidden'; } return; } if (!this.dirty) this.cv.style.visibility = 'visible'; this.dirty = true;
    if (dt > .036 && ++this.slow === 24) this.gl.setPixelRatio(1);
    const W = this.vw / 2, Hh = this.vh / 2, phone = this.vw < this.vh, unit = phone ? this.vw / 5.6 : this.vh / 5.4, q = calm.matches ? .15 : 1;
    this.list = this.list.filter(o => {
      o.t += dt; const { p, t, dur } = o, g = p.group; if (t > dur) { g.visible = false; return false; }
      const i = Math.min(1, t / .16), e = Math.min(1, Math.max(0, (dur - t) / .28)), k = Math.min(i * i * (3 - 2 * i) * (1 + .16 * Math.sin(Math.min(1, t / .42) * Math.PI)), e), tt = t + o.seed, sc = o.loud > .5 ? Math.min(1, t / .09) * (t < 1.7 ? .82 + .18 * Math.sin(t * 34) : .25 + .75 * Math.abs(Math.sin(t * 11))) : .1 + .3 * Math.abs(Math.sin(t * 9)) * (t > .3 && t < 2.2 ? 1 : 0);
      p.pose(Math.min(1, sc * (o.loud > .5 ? 1 : .8)) * e, tt * q, o.teeth && t > 2.5 && t < 4 ? (t - 2.5) / 1.5 : 0); const s = unit * (o.small ? .8 : 1.12), jx = Math.sin(tt * 43) * .05 * o.loud * q, jy = Math.cos(tt * 51) * .05 * o.loud * q; g.scale.setScalar(s); g.rotation.set(0, 0, 0);
      const full = Math.min(this.vh / 6.3, this.vw / (phone ? 4.7 : 5)) * (o.small ? .86 : 1);
      if (o.from === 'lunge') { const b = Math.min(1, Math.max(0, (t - 1.05) / .3)), z = b * b * (3 - 2 * b), big = s * (1.42 + .3 * Math.min(1, t)), S = big + (full * .98 - big) * z, y0 = -Hh * (phone ? .12 : .2), y1 = phone ? Hh * .3 : Hh - S * 2.0; g.scale.setScalar(S); g.position.set(jx, -Hh - S * 3 + k * (S * 3 + Hh + y0 + (y1 - y0) * z) + jy, 0); g.rotation.x = .06; g.rotation.z = z * Math.sin(t * 9) * .1 * q; }
      else if (o.from === 'top') { g.rotation.z = Math.PI; g.position.set((phone ? 0 : W * .38) + jx, Hh + s * 3 - k * s * 4.7 + jy, 0); g.rotation.y = .1; }
      else if (o.from === 'choir') { const c = phone ? (o.slot % 2) * 2 - 1 : (o.slot - 1.5) / 1.5, row = phone && o.slot > 1, S = Math.min(this.vw / (phone ? 7 : 13), this.vh / 7); g.scale.setScalar(S); g.position.set(c * W * (phone ? .5 : .74) + jx, -Hh - S * 4 + k * S * (row ? 11.2 : 7.4) + jy, row ? -2 : 0); g.rotation.y = -c * .3; g.rotation.z = Math.sin(tt * 6 + o.slot) * .09 * q; }
      else { const d = o.from === 'left' || o.from === 'peek' ? -1 : 1, S = full * .96, inn = o.from === 'peek' ? .55 : phone ? .95 : 2.0; g.scale.setScalar(S); g.position.set(d * (W + S * 3 - k * S * (3 + inn)) + jx, (phone ? -Hh * .12 : Hh - S * 2.1) + jy, 0); g.rotation.z = d * (o.from === 'peek' ? .4 : phone ? .3 : .16) + Math.sin(t * 10) * .04 * q; g.rotation.y = -d * .34; }
      return true;
    });
    for (const o of this.cars) if (o.live) { o.t += dt; o.x += o.d * o.sp * dt * (.75 + this.vel * .8) * (calm.matches ? .6 : 1); o.a += o.w * dt * (.7 + this.vel) * q; const g = o.c.group; g.position.set(o.x, o.y + Math.sin(o.t * 5) * .15, -2.5); g.rotation.set(o.tilt, o.a, 0, 'XYZ'); o.c.spin(dt * 9); if (o.x * o.d > W * 1.2 + 3) { o.live = false; g.visible = false; } }
    this.gl.render(this.s, this.cam);
  }
}
export function muteButton() { const b = $('mute'); b.onclick = () => { const m = !muted(); setMuted(m); if (m) window.speechSynthesis?.cancel(); b.textContent = m ? 'Unmute grandpa' : 'Mute grandpa'; b.setAttribute('aria-pressed', m); const y = $('yell'); y.textContent = m ? 'YOU CAN MUTE ME. YOU CANNOT MUTE THE TRUTH.' : 'I KNEW YOU WOULD MISS ME.'; y.className = 'on right soft'; setTimeout(() => { y.className = ''; }, 2200); }; }
