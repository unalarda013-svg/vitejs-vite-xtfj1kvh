import { useState } from 'react'
import { DECKS, wordId, type DeckId } from '../data/vocab'
import { countLearned, vocabCards, type Card, type VocabDir } from '../lib/cards'
import { LEARNED_BOX, type Progress } from '../lib/progress'
import { speak } from '../lib/speech'

interface Props {
  p: Progress
  start: (title: string, pool: Card[]) => void
}

export default function VocabView({ p, start }: Props) {
  const [dir, setDir] = useState<VocabDir>('jp-tr')
  const [open, setOpen] = useState<DeckId | null>(null)

  return (
    <div className="page">
      <h1>Kelimeler</h1>
      <p className="muted">
        Önce <b>Japonca → Türkçe</b> ile tanı, sonra <b>Türkçe → Japonca</b> ile kendin hatırla. İkincisi daha
        zor ama asıl öğrenme orada.
      </p>

      <div className="seg">
        <button className={dir === 'jp-tr' ? 'on' : ''} onClick={() => setDir('jp-tr')}>日本語 → Türkçe</button>
        <button className={dir === 'tr-jp' ? 'on' : ''} onClick={() => setDir('tr-jp')}>Türkçe → 日本語</button>
      </div>

      {DECKS.map((d) => {
        const pool = vocabCards([d.id], dir)
        const learned = countLearned(pool, p, LEARNED_BOX)
        return (
          <section key={d.id} className="card deck">
            <div className="deck-head">
              <span className="deck-emoji">{d.emoji}</span>
              <div className="deck-info">
                <b>{d.title}</b>
                <span className="muted small">{d.desc} · {learned}/{pool.length} öğrenildi</span>
                <div className="bar thin"><div style={{ width: `${(learned / pool.length) * 100}%` }} /></div>
              </div>
            </div>
            <div className="deck-actions">
              <button className="btn primary" onClick={() => start(d.title, pool)}>▶ Çalış</button>
              <button className="btn ghost" onClick={() => setOpen(open === d.id ? null : d.id)}>
                {open === d.id ? 'Listeyi kapat' : 'Listeye bak'}
              </button>
            </div>
            {open === d.id && (
              <ul className="word-list">
                {d.words.map((w) => {
                  const box = p.cards[wordId(w)]?.box ?? -1
                  return (
                    <li key={w.id} onClick={() => speak(w.kana)}>
                      <span className={`dot b${box < 0 ? 'x' : Math.min(6, box)}`} />
                      <span className="jp wl-jp">{w.jp}</span>
                      {w.jp !== w.kana && <span className="jp wl-kana">{w.kana}</span>}
                      <span className="wl-tr">{w.tr}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
