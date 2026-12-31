// Küçük satranç motoru: 0x88 tahta, alfa-beta, yinelemeli derinleşme.
// Taşlar: 1 piyon, 2 at, 3 fil, 4 kale, 5 vezir, 6 şah; siyahlar negatif.
type Side = 1 | -1
interface M { from: number; to: number; promo: number; cap: number; ep: boolean; castle: boolean }
interface Undo { piece: number; castling: number; ep: number }

const N = [-33, -31, -18, -14, 14, 18, 31, 33]
const B = [-17, -15, 15, 17]
const R = [-16, -1, 1, 16]
const K = [...B, ...R]
const VAL = [0, 100, 320, 330, 500, 900, 0]
const MATE = 100000

// Beyazın gözünden kare değerleri, ilk satır 8. yatay
const PST: number[][] = [
  [],
  [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
]
const KING_END = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]

const sqName = (s: number) => 'abcdefgh'[s & 7] + (8 - (s >> 4))
const sqIndex = (n: string) => (8 - Number(n[1])) * 16 + 'abcdefgh'.indexOf(n[0])

class Timeout extends Error {}

export class Position {
  board = new Int8Array(128)
  side: Side = 1
  castling = 15 // 1 K, 2 Q, 4 k, 8 q
  ep = -1
  kings = [0x74, 0x04] // [beyaz, siyah]
  /** Saldırganlık: bu taraf, taşlarını rakip şahın yakınında görmeyi sever. */
  attack: { side: Side; weight: number } | null = null

  constructor() {
    const back = [4, 2, 3, 5, 6, 3, 2, 4]
    for (let f = 0; f < 8; f++) {
      this.board[f] = -back[f]
      this.board[16 + f] = -1
      this.board[96 + f] = 1
      this.board[112 + f] = back[f]
    }
  }

  key() { return this.board.join() + this.side + ',' + this.castling }

  attacked(sq: number, by: Side) {
    const b = this.board
    // Beyaz piyon yukarı (-16) vurur: saldıran, karenin altındadır
    for (const d of [15, 17]) { const s = sq + d * by; if (!(s & 0x88) && b[s] === by) return true }
    for (const d of N) { const s = sq + d; if (!(s & 0x88) && b[s] === 2 * by) return true }
    for (const d of K) { const s = sq + d; if (!(s & 0x88) && b[s] === 6 * by) return true }
    for (let i = 0; i < 8; i++) {
      const d = K[i], slider = (i < 4 ? 3 : 4) * by
      for (let s = sq + d; !(s & 0x88); s += d) {
        if (b[s]) { if (b[s] === slider || b[s] === 5 * by) return true; break }
      }
    }
    return false
  }

  inCheck(side: Side) { return this.attacked(this.kings[side === 1 ? 0 : 1], -side as Side) }

  /** Sözde yasal hamleler; şahın açıkta kalması make() sonrasında elenir. */
  moves(capsOnly = false): M[] {
    const b = this.board, me = this.side, out: M[] = []
    const add = (from: number, to: number, promo = 0, ep = false, castle = false) =>
      out.push({ from, to, promo, cap: ep ? 1 : Math.abs(b[to]), ep, castle })
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue }
      const p = b[s] * me
      if (p <= 0) continue
      if (p === 1) {
        const up = -16 * me, last = me === 1 ? 0 : 7, start = me === 1 ? 6 : 1
        const push = (to: number, ep = false) => {
          if (to >> 4 === last) for (const q of capsOnly ? [5] : [5, 2, 4, 3]) add(s, to, q)
          else add(s, to, 0, ep)
        }
        if (!b[s + up] && (!capsOnly || (s + up) >> 4 === last)) {
          push(s + up)
          if (!capsOnly && s >> 4 === start && !b[s + 2 * up]) add(s, s + 2 * up)
        }
        for (const d of [up - 1, up + 1]) {
          const t = s + d
          if (t & 0x88) continue
          if (b[t] * me < 0) push(t)
          else if (t === this.ep) push(t, true)
        }
        continue
      }
      const dirs = p === 2 ? N : p === 3 ? B : p === 4 ? R : K
      for (const d of dirs) {
        for (let t = s + d; !(t & 0x88); t += d) {
          if (b[t]) { if (b[t] * me < 0) add(s, t); break }
          if (!capsOnly) add(s, t)
          if (p === 2 || p === 6) break
        }
      }
      if (p === 6 && !capsOnly) {
        const kBit = me === 1 ? 1 : 4, foe = -me as Side
        if (this.castling & kBit && !b[s + 1] && !b[s + 2] && !this.attacked(s, foe) && !this.attacked(s + 1, foe)) add(s, s + 2, 0, false, true)
        if (this.castling & (kBit * 2) && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s, foe) && !this.attacked(s - 1, foe)) add(s, s - 2, 0, false, true)
      }
    }
    return out
  }

  make(m: M): Undo | null {
    const b = this.board, me = this.side
    const u: Undo = { piece: b[m.from], castling: this.castling, ep: this.ep }
    const target = b[m.to]
    ;(m as M & { t: number }).t = target
    b[m.to] = m.promo ? m.promo * me : u.piece
    b[m.from] = 0
    if (m.ep) b[m.to + 16 * me] = 0
    if (m.castle) {
      const right = m.to > m.from
      b[right ? m.to + 1 : m.to - 2] = 0
      b[right ? m.to - 1 : m.to + 1] = 4 * me
    }
    if (u.piece * me === 6) this.kings[me === 1 ? 0 : 1] = m.to
    for (const s of [m.from, m.to]) {
      if (s === 0x74) this.castling &= ~3
      else if (s === 0x04) this.castling &= ~12
      else if (s === 0x77) this.castling &= ~1
      else if (s === 0x70) this.castling &= ~2
      else if (s === 0x07) this.castling &= ~4
      else if (s === 0x00) this.castling &= ~8
    }
    this.ep = u.piece * me === 1 && Math.abs(m.to - m.from) === 32 ? (m.to + m.from) / 2 : -1
    this.side = -me as Side
    if (this.inCheck(me)) { this.unmake(m, u); return null }
    return u
  }

  unmake(m: M, u: Undo) {
    const b = this.board, me = -this.side as Side
    this.side = me
    this.castling = u.castling
    this.ep = u.ep
    b[m.from] = u.piece
    b[m.to] = (m as M & { t: number }).t
    if (m.ep) b[m.to + 16 * me] = -me
    if (m.castle) {
      const right = m.to > m.from
      b[right ? m.to + 1 : m.to - 2] = 4 * me
      b[right ? m.to - 1 : m.to + 1] = 0
    }
    if (u.piece * me === 6) this.kings[me === 1 ? 0 : 1] = m.from
  }

  evaluate() {
    let score = 0, heavy = 0
    const hunt = this.attack, prey = hunt ? this.kings[hunt.side === 1 ? 1 : 0] : 0
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue }
      const p = this.board[s]
      if (!p) continue
      const a = Math.abs(p)
      if (a > 1 && a < 6) heavy += VAL[a]
      if (a === 6) continue
      if (hunt && a > 1 && p * hunt.side > 0) {
        const far = Math.max(Math.abs((s >> 4) - (prey >> 4)), Math.abs((s & 7) - (prey & 7)))
        score += hunt.side * hunt.weight * (7 - far)
      }
      const i = (s >> 4) * 8 + (s & 7)
      score += p > 0 ? VAL[a] + PST[a][i] : -(VAL[a] + PST[a][i ^ 56])
    }
    const table = heavy < 2600 ? KING_END : PST[6]
    const at = (s: number) => (s >> 4) * 8 + (s & 7)
    score += table[at(this.kings[0])] - table[at(this.kings[1]) ^ 56]
    return score * this.side
  }

  play(uci: string) {
    const from = sqIndex(uci), to = sqIndex(uci.slice(2)), promo = uci[4] ? ' pnbrqk'.indexOf(uci[4]) : 0
    const m = this.moves().find((x) => x.from === from && x.to === to && x.promo === promo)
    if (!m || !this.make(m)) throw new Error('Geçersiz hamle: ' + uci)
  }
}

const uci = (m: M) => sqName(m.from) + sqName(m.to) + (m.promo ? ' pnbrqk'[m.promo] : '')
const order = (ms: M[], pos: Position) => {
  const v = (m: M) => (m.cap ? VAL[m.cap] * 10 - VAL[Math.abs(pos.board[m.from])] + 10000 : 0) + VAL[m.promo]
  return ms.map((m) => [v(m), m] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1])
}

export const LEVELS = [
  { name: 'Çırak', depth: 1, noise: 160, ms: 300 },
  { name: 'Kalfa', depth: 2, noise: 40, ms: 500 },
  { name: 'Usta', depth: 4, noise: 0, ms: 900 },
  { name: 'Üstat', depth: 12, noise: 0, ms: 2000 },
]

export interface Skill { depth: number; noise: number; ms: number; attack?: number }

export const bestMove = (history: string[], level: number) => think(history, LEVELS[level])?.uci ?? null

/** En iyi hamle ve hamle sırası gelen taraf açısından puanı (piyon = 100). */
export function think(history: string[], { depth: maxDepth, noise, ms, attack }: Skill): { uci: string; score: number } | null {
  const pos = new Position()
  const seen = new Set([pos.key()])
  for (const h of history) { pos.play(h); seen.add(pos.key()) }
  if (attack) pos.attack = { side: pos.side, weight: attack }
  const deadline = Date.now() + ms
  let nodes = 0

  const quiet = (alpha: number, beta: number): number => {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) throw new Timeout()
    const stand = pos.evaluate()
    if (stand >= beta) return stand
    if (stand > alpha) alpha = stand
    for (const m of order(pos.moves(true), pos)) {
      const u = pos.make(m)
      if (!u) continue
      const s = -quiet(-beta, -alpha)
      pos.unmake(m, u)
      if (s >= beta) return s
      if (s > alpha) alpha = s
    }
    return alpha
  }
  const search = (depth: number, alpha: number, beta: number, ply: number): number => {
    const check = pos.inCheck(pos.side)
    if (check && ply < 20) depth++
    if (depth <= 0) return quiet(alpha, beta)
    if ((++nodes & 1023) === 0 && Date.now() > deadline) throw new Timeout()
    let any = false
    for (const m of order(pos.moves(), pos)) {
      const u = pos.make(m)
      if (!u) continue
      any = true
      const s = -search(depth - 1, -beta, -alpha, ply + 1)
      pos.unmake(m, u)
      if (s >= beta) return s
      if (s > alpha) alpha = s
    }
    return any ? alpha : check ? -MATE + ply : 0
  }

  let root = order(pos.moves(), pos).filter((m) => {
    const u = pos.make(m)
    if (u) pos.unmake(m, u)
    return u
  })
  if (!root.length) return null
  let best = root[0], score = 0
  try {
    for (let d = 1; d <= maxDepth; d++) {
      let alpha = -Infinity
      let cur = root[0]
      for (const m of root) {
        const u = pos.make(m)!
        const s = (seen.has(pos.key()) ? 0 : -search(d - 1, -Infinity, noise ? Infinity : -alpha, 1)) + (Math.random() - 0.5) * noise
        pos.unmake(m, u)
        if (s > alpha) { alpha = s; cur = m }
      }
      best = cur
      score = alpha
      root = [cur, ...root.filter((m) => m !== cur)]
      if (alpha > MATE - 100) break
    }
  } catch (e) {
    if (!(e instanceof Timeout)) throw e
  }
  return { uci: uci(best), score }
}
