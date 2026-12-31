import type { Skill } from '../satranc/engine'

export interface Player { name: string; style: string; skill: Skill }
export const PLAYERS: Player[] = [
  { name: 'Alev', style: 'Saldırır, geri adım atmaz', skill: { depth: 5, noise: 0, ms: 1100, attack: 9 } },
  { name: 'Buzul', style: 'Sabırlı, hata bekler', skill: { depth: 5, noise: 0, ms: 1100 } },
  { name: 'Şimşek', style: 'Hızlı oynar, risk alır', skill: { depth: 2, noise: 50, ms: 500, attack: 6 } },
  { name: 'Derviş', style: 'Uzun düşünür, derin görür', skill: { depth: 14, noise: 0, ms: 2600 } },
]

/** Her maç farklı başlasın diye açılışlar kitaptan gelir. */
export const OPENINGS: [string, string][] = [
  ['İtalyan Açılışı', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'],
  ['Evans Gambiti', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4'],
  ['Şah Gambiti', 'e2e4 e7e5 f2f4 e5f4 g1f3 g7g5'],
  ['İspanyol Açılışı', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6'],
  ['İskoç Oyunu', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6'],
  ['Viyana Oyunu', 'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5'],
  ['Sicilya Savunması', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6'],
  ['Sicilya, Ejder', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6'],
  ['Fransız Savunması', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6'],
  ['Caro-Kann', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5'],
  ['İskandinav Savunması', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5'],
  ['Vezir Gambiti', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7'],
  ['Şah-Hint Savunması', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6'],
  ['Hollanda Savunması', 'd2d4 f7f5 g2g3 g8f6 f1g2 e7e6'],
  ['İngiliz Açılışı', 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6'],
]
