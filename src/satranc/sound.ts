let ctx: AudioContext | null = null

const note = (freq: number, at: number, len: number, type: OscillatorType, vol: number) => {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + len)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + len)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + len)
}

export function play(kind: 'move' | 'capture' | 'check' | 'end') {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    if (kind === 'move') note(320, 0.12, 0.09, 'triangle', 0.35)
    if (kind === 'capture') { note(210, 0.12, 0.12, 'square', 0.12); note(520, 0.15, 0.1, 'triangle', 0.25) }
    if (kind === 'check') { note(660, 0.12, 0.14, 'triangle', 0.3); note(880, 0.24, 0.18, 'triangle', 0.25) }
    if (kind === 'end') [523, 659, 784, 1047].forEach((f, i) => note(f, 0.2 + i * 0.13, 0.4, 'triangle', 0.25))
  } catch { /* ses yoksa oyun sessiz sürer */ }
}
