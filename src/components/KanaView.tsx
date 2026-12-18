import { useState } from 'react'
import { convert, GROUP_LABEL, GROUP_ROWS, kanaId, type KanaGroup, type Script } from '../data/kana'
import { kanaCards, type Card } from '../lib/cards'
import type { Progress } from '../lib/progress'
import { speak } from '../lib/speech'

interface Props {
  p: Progress
  start: (title: string, pool: Card[]) => void
}

const GROUPS: KanaGroup[] = ['temel', 'dakuten', 'yoon']

export default function KanaView({ p, start }: Props) {
  const [script, setScript] = useState<Script>('hiragana')
  const [groups, setGroups] = useState<KanaGroup[]>(['temel'])
  const [shown, setShown] = useState<string | null>(null)

  const toggle = (g: KanaGroup) =>
    setGroups((gs) => (gs.includes(g) ? (gs.length > 1 ? gs.filter((x) => x !== g) : gs) : [...gs, g]))

  const label = script === 'hiragana' ? 'Hiragana' : 'Katakana'

  return (
    <div className="page">
      <h1>Kana</h1>
      <p className="muted">
        Japonca'nın iki alfabesi. <b>Hiragana</b> Japon kelimeler ve ekler için, <b>katakana</b> yabancı
        kelimeler için (ケーブル = kablo). Önce hiragana, sonra katakana.
      </p>

      <div className="seg">
        {(['hiragana', 'katakana'] as Script[]).map((s) => (
          <button key={s} className={script === s ? 'on' : ''} onClick={() => setScript(s)}>
            {s === 'hiragana' ? 'ひらがな' : 'カタカナ'}
          </button>
        ))}
      </div>

      <div className="chips">
        {GROUPS.map((g) => (
          <button key={g} className={`chip ${groups.includes(g) ? 'on' : ''}`} onClick={() => toggle(g)}>
            {GROUP_LABEL[g]}
          </button>
        ))}
      </div>

      <button className="btn primary wide" onClick={() => start(`${label} çalış`, kanaCards(script, groups))}>
        ▶ {label} çalış (10 soru)
      </button>

      <p className="muted small legend">
        Bir karaktere dokun: sesini duy. Renk ne kadar iyi bildiğini gösterir:
        <span className="lg b0" /> yeni <span className="lg b2" /> öğreniyor <span className="lg b4" /> iyi <span className="lg b6" /> usta
      </p>

      {GROUPS.filter((g) => groups.includes(g)).map((g) => (
        <section key={g} className="kana-section">
          <h3>{GROUP_LABEL[g]}</h3>
          <div className={`kana-grid ${g === 'yoon' ? 'cols3' : ''}`}>
            {GROUP_ROWS[g].flatMap((row, r) =>
              row.map((cell, c) => {
                if (!cell) return <div key={`${r}-${c}`} className="kana-cell empty" />
                const [k, romaji] = cell
                const ch = convert(k, script)
                const st = p.cards[kanaId(script, k)]
                const box = st ? Math.min(6, st.box) : -1
                const id = `${r}-${c}`
                return (
                  <button
                    key={id}
                    className={`kana-cell b${box < 0 ? 'x' : box}`}
                    onClick={() => {
                      speak(ch)
                      setShown(id)
                    }}
                  >
                    <span className="jp">{ch}</span>
                    <small className={shown === id ? 'show' : ''}>{romaji}</small>
                  </button>
                )
              }),
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
