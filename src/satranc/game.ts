import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'

export interface Settings { mode: 'ai' | 'two'; level: number; human: Color; minutes: number }
export interface State {
  settings: Settings
  moves: string[]
  clocks: { w: number; b: number }
  over: { winner: Color; reason: string } | null // terk veya süre
  view: number | null // geçmişte bakılan hamle, null = canlı
  flipped: boolean
}
export type Action =
  | { type: 'move'; uci: string; at: number }
  | { type: 'undo' }
  | { type: 'new'; settings: Settings }
  | { type: 'resign'; loser: Color }
  | { type: 'tick'; side: Color; ms: number }
  | { type: 'view'; ply: number }
  | { type: 'flip' }

export const replay = (moves: string[]) => {
  const c = new Chess()
  for (const m of moves) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  return c
}

const fresh = (settings: Settings, moves: string[] = []): State => ({
  settings, moves, clocks: { w: settings.minutes * 60000, b: settings.minutes * 60000 },
  over: null, view: null, flipped: settings.mode === 'ai' && settings.human === 'b',
})

const KEY = 'satranc-v1'
export const save = (s: State) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* kayıt kapalı */ } }
export const load = (): State => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null
    if (s) { replay(s.moves); return { ...s, view: null } }
  } catch { /* bozuk kayıt: yeni oyun */ }
  // İlk açılış, sohbette başlayan maçtan sürer
  return fresh({ mode: 'ai', level: 1, human: 'w', minutes: 0 }, ['e2e4', 'e7e5', 'g1f3', 'b8c6'])
}

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'move':
      if (a.at !== s.moves.length || s.over) return s
      return { ...s, moves: [...s.moves, a.uci], view: null }
    case 'undo': {
      const human = s.settings.human === 'w' ? 0 : 1
      let n = s.moves.length - 1
      if (s.settings.mode === 'ai' && n % 2 !== human) n--
      return n < 0 ? s : { ...s, moves: s.moves.slice(0, n), over: null, view: null }
    }
    case 'new': return fresh(a.settings)
    case 'resign': return { ...s, over: { winner: a.loser === 'w' ? 'b' : 'w', reason: 'Terk' }, view: null }
    case 'tick': {
      if (s.over) return s
      const left = Math.max(0, s.clocks[a.side] - a.ms)
      const over = left ? null : { winner: (a.side === 'w' ? 'b' : 'w') as Color, reason: 'Süre bitti' }
      return { ...s, clocks: { ...s.clocks, [a.side]: left }, over }
    }
    case 'view': {
      const ply = Math.max(0, Math.min(s.moves.length, a.ply))
      return { ...s, view: ply === s.moves.length ? null : ply }
    }
    case 'flip': return { ...s, flipped: !s.flipped }
  }
}

export interface Man { id: string; type: PieceSymbol; color: Color; square: Square; dead: boolean }

/** Her taşa kalıcı kimlik verir; böylece hamle, geri alma ve yeni oyun hep kayarak canlanır. */
export function placeMen(history: Move[]): Man[] {
  const men: Man[] = new Chess().board().flat().flatMap((p) => p ? [{ id: p.square, type: p.type, color: p.color, square: p.square, dead: false }] : [])
  const at = (sq: string) => men.find((m) => !m.dead && m.square === sq)
  for (const m of history) {
    if (m.captured) {
      const victim = at(m.isEnPassant() ? m.to[0] + m.from[1] : m.to)
      if (victim) victim.dead = true
    }
    const man = at(m.from)!
    man.square = m.to
    if (m.promotion) man.type = m.promotion
    if (m.isKingsideCastle() || m.isQueensideCastle()) {
      const k = m.isKingsideCastle()
      at((k ? 'h' : 'a') + m.from[1])!.square = ((k ? 'f' : 'd') + m.from[1]) as Square
    }
  }
  return men
}

const TR: Record<string, string> = { K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A' }
export const trSan = (san: string) => san.replace(/[KQRBN]/g, (c) => TR[c])
export const NAMES: Record<PieceSymbol, string> = { p: 'piyon', n: 'at', b: 'fil', r: 'kale', q: 'vezir', k: 'şah' }
