import { convert, kanaId, kanaList, type KanaGroup, type Script } from '../data/kana'
import { DECKS, wordId, type DeckId } from '../data/vocab'
import type { Progress } from './progress'

/** Quiz'de sorulabilecek her şey bu biçime dönüştürülür */
export interface Card {
  id: string
  prompt: string
  sub?: string // istemin altındaki küçük ipucu (okunuş vb.)
  answer: string
  speak?: string // seslendirilecek Japonca
  big?: boolean // istem büyük harf (kana) mı
  jpAnswer?: boolean // cevaplar Japonca mı (font)
  reveal?: string // cevaptan sonra gösterilecek ek bilgi
}

export interface Question extends Card {
  choices: string[]
  isNew: boolean
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function kanaCards(script: Script, groups: KanaGroup[]): Card[] {
  return groups.flatMap((g) =>
    kanaList(g).map((k) => {
      const ch = convert(k.kana, script)
      return { id: kanaId(script, k.kana), prompt: ch, answer: k.romaji, speak: ch, big: true }
    }),
  )
}

export type VocabDir = 'jp-tr' | 'tr-jp'

export function vocabCards(deckIds: DeckId[], dir: VocabDir): Card[] {
  return DECKS.filter((d) => deckIds.includes(d.id)).flatMap((d) =>
    d.words.map((w) => {
      const showKana = w.jp !== w.kana
      if (dir === 'jp-tr') {
        return {
          id: wordId(w),
          prompt: w.jp,
          sub: showKana ? w.kana : undefined,
          answer: w.tr,
          speak: w.kana,
        }
      }
      // Ters yön aynı kartın ilerlemesini paylaşmasın diye ayrı id
      return {
        id: `${wordId(w)}:r`,
        prompt: w.tr,
        answer: w.jp,
        speak: w.kana,
        jpAnswer: true,
        reveal: showKana ? `${w.jp} = ${w.kana}` : undefined,
      }
    }),
  )
}

export function allCards(): Card[] {
  const all: Card[] = [
    ...kanaCards('hiragana', ['temel', 'dakuten', 'yoon']),
    ...kanaCards('katakana', ['temel', 'dakuten', 'yoon']),
    ...vocabCards(['ifade', 'n5', 'is'], 'jp-tr'),
    ...vocabCards(['ifade', 'n5', 'is'], 'tr-jp'),
  ]
  return all
}

/** Doğru cevap + havuzdan 3 farklı yanlış cevap */
function kindOf(id: string) {
  if (id.startsWith('h:') || id.startsWith('k:')) return 'kana'
  return id.endsWith(':r') ? 'tr-jp' : 'jp-tr'
}

export function makeChoices(card: Card, pool: Card[], n = 4): string[] {
  const kind = kindOf(card.id)
  const same = pool.filter((c) => kindOf(c.id) === kind)
  const wrong = shuffle(
    Array.from(new Set(same.map((c) => c.answer))).filter((a) => a !== card.answer),
  ).slice(0, n - 1)
  return shuffle([card.answer, ...wrong])
}

/**
 * Oturum seçimi: önce zamanı gelen tekrarlar, sonra yeni kartlar (sırayla),
 * yetmezse en zayıf kartlar.
 */
export function buildSession(pool: Card[], p: Progress, size = 10, maxNew = 5): Question[] {
  const now = Date.now()
  const due = pool
    .filter((c) => p.cards[c.id] && p.cards[c.id].due <= now)
    .sort((a, b) => p.cards[a.id].box - p.cards[b.id].box || p.cards[a.id].due - p.cards[b.id].due)
  const fresh = pool.filter((c) => !p.cards[c.id])

  const picked: Card[] = due.slice(0, size)
  const newOnes = fresh.slice(0, Math.min(maxNew, size - picked.length))
  picked.push(...newOnes)

  if (picked.length < size) {
    const chosen = new Set(picked.map((c) => c.id))
    const weakest = pool
      .filter((c) => !chosen.has(c.id) && p.cards[c.id])
      .sort((a, b) => p.cards[a.id].box - p.cards[b.id].box || Math.random() - 0.5)
    picked.push(...weakest.slice(0, size - picked.length))
  }
  // Hâlâ eksikse (ör. hiç ilerleme yok ve maxNew küçük) yeni kartlarla doldur
  if (picked.length < size) {
    const chosen = new Set(picked.map((c) => c.id))
    picked.push(...fresh.filter((c) => !chosen.has(c.id)).slice(0, size - picked.length))
  }

  return shuffle(picked).map((c) => ({ ...c, choices: makeChoices(c, pool), isNew: !p.cards[c.id] }))
}

export function countDue(pool: Card[], p: Progress) {
  const now = Date.now()
  return pool.filter((c) => p.cards[c.id] && p.cards[c.id].due <= now).length
}

export function countLearned(pool: Card[], p: Progress, minBox: number) {
  return pool.filter((c) => (p.cards[c.id]?.box ?? 0) >= minBox).length
}
