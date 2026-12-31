let ctx: AudioContext | null = null
let on = false

export function setSound(v: boolean) {
  on = v
  try { if (v) { ctx ??= new AudioContext(); void ctx.resume() } } catch { on = false }
  return on
}

function noise(len: number, freq: number, q: number, vol: number, delay = 0, swell = 0) {
  if (!ctx) return
  const n = Math.floor(ctx.sampleRate * len), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + delay
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(swell ? 0.001 : vol, t)
  if (swell) g.gain.exponentialRampToValueAtTime(vol, t + swell)
  g.gain.exponentialRampToValueAtTime(0.001, t + len)
  src.connect(f).connect(g).connect(ctx.destination)
  src.start(t)
}
function thump(freq: number, len: number, vol: number, delay = 0) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.45, t + len)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len)
}

export function hear(kind: 'place' | 'hit' | 'check' | 'gasp' | 'cheer') {
  if (!on) return
  if (kind === 'place') { noise(0.07, 1500, 1.2, 0.7); thump(190, 0.1, 0.5) }
  if (kind === 'hit') { noise(0.12, 2300, 0.8, 1); thump(130, 0.2, 0.8); noise(0.06, 1200, 2, 0.5, 0.16) }
  if (kind === 'check') for (const d of [0, 0.22, 0.8, 1.02]) thump(70, 0.2, 0.9, d) // kalp atışı
  if (kind === 'gasp') noise(1.1, 650, 0.9, 0.22, 0, 0.35)
  if (kind === 'cheer') { noise(4.5, 1100, 0.4, 0.4, 0.3, 0.7); noise(4, 2600, 0.6, 0.2, 0.4, 0.9) }
}
