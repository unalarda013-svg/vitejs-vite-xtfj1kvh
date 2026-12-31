import type { Chess, Move, PieceSymbol } from 'chess.js'

const ACC: Record<PieceSymbol, string> = { p: 'piyonu', n: 'atı', b: 'fili', r: 'kaleyi', q: 'veziri', k: 'şahı' }
const NOM: Record<PieceSymbol, string> = { p: 'piyon', n: 'at', b: 'fil', r: 'kale', q: 'vezir', k: 'şah' }
const any = (...a: string[]) => a[Math.floor(Math.random() * a.length)]
const cap = (s: string) => s[0].toLocaleUpperCase('tr') + s.slice(1)

/** Bir hamleyi spiker gibi anlatır. gain: hamleyi yapanın kazandığı puan (piyon = 100). */
export function comment(m: Move, game: Chess, who: string, foe: string, before: number, after: number, opening: string | null) {
  const gain = after - before, piece = cap(NOM[m.piece])
  if (game.isCheckmate()) return `Şah mat! ${who} maçı ${m.to} karesinde bitirdi.`
  if (m.promotion) return `Piyon son sıraya ulaştı ve ${NOM[m.promotion]} oldu!`
  if (after > 90000 && before < 90000) return `${who} matı gördü! ${foe} için kaçış kalmadı.`
  if (game.isCheck()) return m.captured ? `${piece} ${m.to} karesinde ${ACC[m.captured]} aldı, üstelik şah!` : any(`Şah! ${foe} hemen cevap bulmalı.`, `${piece} ${m.to} karesinden şah çekiyor!`, `Şah! Salonda nefesler tutuldu.`)
  if (m.isKingsideCastle()) return `${who} kısa rok attı, şah güvende.`
  if (m.isQueensideCastle()) return `${who} uzun rok attı. Kanatlarda yarış başlıyor.`
  if (gain < -250) return any(`Bu büyük bir hata olabilir! ${foe} fırsatı yakaladı.`, `${who} burada bir şeyi gözden kaçırdı.`)
  if (m.captured === 'q') return m.piece === 'q' ? 'Vezirler değişiliyor! Oyunun havası bir anda değişti.' : `Vezir düştü! ${who} rakibinin veziri için ${NOM[m.piece]} kullandı.`
  if (m.captured && gain > 200) return `${who} ${ACC[m.captured]} kazandı. Denge bozuluyor!`
  if (m.captured) return any(`${piece} ${m.to} karesinde ${ACC[m.captured]} aldı.`, `${who} ${ACC[m.captured]} tahtadan indirdi.`)
  if (opening) return opening
  if (after > 500) return any(`${who} baskıyı artırıyor.`, `${foe} giderek sıkışıyor.`)
  if (after < -500) return any(`${who} tutunacak bir dal arıyor.`, `${who} için zor dakikalar.`)
  if (Math.abs(after) < 60) return any('Denge sürüyor, kimse açık vermiyor.', `${piece} ${m.to} karesine yerleşti.`, `${who} acele etmiyor.`)
  return any(`${piece} ${m.to} karesine geldi.`, after > 0 ? `${who} bir adım önde.` : `${foe} bir adım önde.`)
}
