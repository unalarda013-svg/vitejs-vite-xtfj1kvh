import { useState } from 'react'
import { KANJI_GROUPS, kanjiId, type Kanji } from '../data/kanji'
import { kanjiCards, type Card, type KanjiMode } from '../lib/cards'
import type { Progress } from '../lib/progress'
import { speak } from '../lib/speech'

interface Props {
  p: Progress
  start: (title: string, pool: Card[]) => void
}

export default function KanjiView({ p, start }: Props) {
  const [mode, setMode] = useState<KanjiMode>('anlam')
  const [groups, setGroups] = useState<string[]>(['sayi'])
  const [open, setOpen] = useState<Kanji | null>(null)

  const toggle = (id: string) =>
    setGroups((gs) => (gs.includes(id) ? (gs.length > 1 ? gs.filter((x) => x !== id) : gs) : [...gs, id]))

  return (
    <div className="page">
      <h1>Kanji</h1>
      <p className="muted">
        JLPT N5'te yaklaşık 80–100 kanji çıkıyor. Burada 86 tane var. Önce <b>anlamı</b> öğren, sonra örnek
        kelimelerle <b>okunuşu</b>. Bir kanjiye dokun: okunuşlar ve örnekler açılır.
      </p>

      <div className="seg">
        <button className={mode === 'anlam' ? 'on' : ''} onClick={() => setMode('anlam')}>漢字 → Anlam</button>
        <button className={mode === 'okunus' ? 'on' : ''} onClick={() => setMode('okunus')}>Kelime → Okunuş</button>
      </div>

      <div className="chips">
        {KANJI_GROUPS.map((g) => (
          <button key={g.id} className={`chip ${groups.includes(g.id) ? 'on' : ''}`} onClick={() => toggle(g.id)}>
            {g.title} ({g.items.length})
          </button>
        ))}
      </div>

      <button
        className="btn primary wide"
        onClick={() => start(mode === 'anlam' ? 'Kanji: anlam' : 'Kanji: okunuş', kanjiCards(groups, mode))}
      >
        ▶ Seçili kanjileri çalış (10 soru)
      </button>

      {KANJI_GROUPS.filter((g) => groups.includes(g.id)).map((g) => (
        <section key={g.id} className="kana-section">
          <h3>{g.title}</h3>
          <div className="kana-grid">
            {g.items.map((k) => {
              const st = p.cards[kanjiId(k.k, mode)]
              const box = st ? Math.min(6, st.box) : -1
              return (
                <button key={k.k} className={`kana-cell b${box < 0 ? 'x' : box}`} onClick={() => setOpen(k)}>
                  <span className="jp">{k.k}</span>
                  <small className="show-muted">{k.tr.split(/[;,]/)[0]}</small>
                </button>
              )
            })}
          </div>
        </section>
      ))}

      {open && (
        <div className="sheet-bg" onClick={() => setOpen(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn sheet-x" onClick={() => setOpen(null)} aria-label="Kapat">✕</button>
            <div className="sheet-head">
              <span className="sheet-kanji jp">{open.k}</span>
              <div>
                <b className="sheet-tr">{open.tr}</b>
                <div className="readings">
                  <span><small>ON</small> <span className="jp">{open.on}</span></span>
                  <span><small>KUN</small> <span className="jp">{open.kun}</span></span>
                </div>
              </div>
            </div>
            <ul className="word-list">
              {open.ex.map((e) => (
                <li key={e.word} onClick={() => speak(e.kana)}>
                  <span className="wl-speak">🔊</span>
                  <span className="jp wl-jp">{e.word}</span>
                  <span className="jp wl-kana">{e.kana}</span>
                  <span className="wl-tr">{e.tr}</span>
                </li>
              ))}
            </ul>
            <p className="muted small">
              ON okunuşu (katakana) genelde birleşik kelimelerde, KUN okunuşu (hiragana) tek başına kullanılır.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
