let ctx, cur, quiet = false, live = new Set();
export const muted = () => quiet;
export const setMuted = m => { quiet = m; if (m) for (const s of live) { try { s.stop(); } catch { /* gone */ } } };
// One-shot shouting, independent of whatever song is playing. The limiter is there for your ears.
let lim;
export function blast(buf, gain = 1, rate = 1) {
  if (quiet || !ctx || ctx.state !== 'running') return; const a = ctx; if (!lim) { lim = a.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.connect(a.destination); }
  const b = a.createBuffer(1, buf.length, 44100); b.copyToChannel(buf, 0); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(lim); live.add(s); s.onended = () => live.delete(s); s.start();
}
export const ac = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); return ctx; };
export const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { /* Safari only */ } };
export function stop() { if (cur) { const c = cur; cur = null; try { c.src.stop(); } catch { /* already over */ } cancelAnimationFrame(c.raf); clearTimeout(c.to); c.end?.(); } }
export function play(chans, sr, { tick, end } = {}) {
  stop(); const a = ac(), b = a.createBuffer(chans.length, chans[0].length, sr); chans.forEach((c, i) => b.copyToChannel(c, i));
  const src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); const t0 = a.currentTime + .05, wall = performance.now() + 50; src.start(t0);
  const me = cur = { src, end };
  const time = () => a.state === 'running' ? a.currentTime - t0 : (performance.now() - wall) / 1000;
  const loop = () => { if (cur !== me) return; const t = time(); if (t >= b.duration) return stop(); if (t >= 0) tick?.(t, b.duration); me.raf = requestAnimationFrame(loop); };
  me.raf = requestAnimationFrame(loop); me.to = setTimeout(() => { if (cur === me) stop(); }, b.duration * 1000 + 1500);
}
export async function mic() {
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const a = ac(), s = a.createMediaStreamSource(st), an = a.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0; s.connect(an); const buf = new Float32Array(8192);
  return { rate: a.sampleRate, read: () => { an.getFloatTimeDomainData(buf); return buf; }, close: () => { st.getTracks().forEach(t => t.stop()); s.disconnect(); } };
}
export const playing = () => !!cur;
