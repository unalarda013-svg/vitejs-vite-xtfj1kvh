export type KanaGroup = 'temel' | 'dakuten' | 'yoon'
export type Script = 'hiragana' | 'katakana'

export interface Kana {
  kana: string
  romaji: string
  group: KanaGroup
}

// Satır satır hiragana tablosu (null = boş hücre)
type Row = [string, string][] | ([string, string] | null)[]

export const TEMEL_ROWS: Row[] = [
  [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
  [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
  [['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
  [['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to']],
  [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
  [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho']],
  [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
  [['や', 'ya'], null, ['ゆ', 'yu'], null, ['よ', 'yo']],
  [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
  [['わ', 'wa'], null, null, null, ['を', 'wo']],
  [['ん', 'n'], null, null, null, null],
]

export const DAKUTEN_ROWS: Row[] = [
  [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
  [['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
  [['だ', 'da'], ['ぢ', 'ji'], ['づ', 'zu'], ['で', 'de'], ['ど', 'do']],
  [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']],
  [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']],
]

export const YOON_ROWS: Row[] = [
  [['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo']],
  [['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho']],
  [['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho']],
  [['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo']],
  [['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo']],
  [['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo']],
  [['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo']],
  [['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo']],
  [['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo']],
  [['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo']],
  [['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo']],
]

export const GROUP_ROWS: Record<KanaGroup, Row[]> = {
  temel: TEMEL_ROWS,
  dakuten: DAKUTEN_ROWS,
  yoon: YOON_ROWS,
}

export const GROUP_LABEL: Record<KanaGroup, string> = {
  temel: 'Temel (46)',
  dakuten: 'Sesli が・ぱ (25)',
  yoon: 'Birleşik きゃ (33)',
}

/** Hiragana → katakana (Unicode'da sabit 0x60 fark var) */
export function toKatakana(s: string): string {
  return Array.from(s)
    .map((ch) => {
      const c = ch.charCodeAt(0)
      return c >= 0x3041 && c <= 0x3096 ? String.fromCharCode(c + 0x60) : ch
    })
    .join('')
}

export function convert(kana: string, script: Script): string {
  return script === 'katakana' ? toKatakana(kana) : kana
}

export function kanaList(group: KanaGroup): Kana[] {
  const out: Kana[] = []
  for (const row of GROUP_ROWS[group]) {
    for (const cell of row) if (cell) out.push({ kana: cell[0], romaji: cell[1], group })
  }
  return out
}

export function kanaId(script: Script, kana: string) {
  return `${script === 'hiragana' ? 'h' : 'k'}:${kana}`
}
