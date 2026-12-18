import { useCallback, useEffect, useRef, useState } from 'react'
import { ALL_KANJI_GROUPS, kanaCards, kanjiCards, makeChoices, shuffle, vocabCards, type Card } from '../lib/cards'
import type { ProgressApi } from '../lib/progress'

interface Props {
  api: ProgressApi
}

const MODES: { key: string; label: string; jp: string; pool: () => Card[] }[] = [
  { key: 'hira', label: 'Hiragana', jp: 'あ', pool: () => kanaCards('hiragana', ['temel', 'dakuten']) },
  { key: 'kata', label: 'Katakana', jp: 'ア', pool: () => kanaCards('katakana', ['temel', 'dakuten']) },
  { key: 'kanji', label: 'Kanji', jp: '漢', pool: () => kanjiCards(ALL_KANJI_GROUPS, 'anlam') },
  { key: 'n5', label: 'N5 Kelime', jp: '語', pool: () => vocabCards(['n5'], 'jp-tr') },
  { key: 'is', label: 'Elektrik', jp: '⚡', pool: () => vocabCards(['is'], 'jp-tr') },
]

const DURATION = 60
const PENALTY = 3

export default function SpeedView({ api }: Props) {
  const [mode, setMode] = useState<(typeof MODES)[number] | null>(null)
  const [pool, setPool] = useState<Card[]>([])
  const [card, setCard] = useState<Card | null>(null)
  const [choices, setChoices] = useState<string[]>([])
  const [time, setTime] = useState(DURATION)
  const [score, setScore] = useState(0)
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null)
  const [over, setOver] = useState(false)
  const last = useRef<string | null>(null)
  const scoreRef = useRef(0)
  const timeRef = useRef(DURATION)
  const modeKey = useRef('')
  const { setBest, addXp } = api

  // Süre bittiğinde: rekoru ve XP'yi kaydet
  const finish = useCallback(() => {
    setOver(true)
    setBest(modeKey.current, scoreRef.current)
    addXp(scoreRef.current * 2)
  }, [setBest, addXp])

  const tick = useCallback((delta: number) => {
    timeRef.current = Math.max(0, timeRef.current - delta)
    setTime(timeRef.current)
    if (timeRef.current === 0) finish()
  }, [finish])

  const draw = useCallback((cards: Card[]) => {
    let c: Card
    do c = cards[Math.floor(Math.random() * cards.length)]
    while (cards.length > 1 && c.id === last.current)
    last.current = c.id
    setCard(c)
    setChoices(makeChoices(c, cards))
  }, [])

  const begin = (m: (typeof MODES)[number]) => {
    const cards = shuffle(m.pool())
    modeKey.current = m.key
    setMode(m)
    setPool(cards)
    setScore(0)
    scoreRef.current = 0
    timeRef.current = DURATION
    setTime(DURATION)
    setOver(false)
    draw(cards)
  }

  useEffect(() => {
    if (!mode || over) return
    const t = window.setInterval(() => tick(1), 1000)
    return () => window.clearInterval(t)
  }, [mode, over, tick])

  const pick = useCallback(
    (c: string) => {
      if (!card || over) return
      if (c === card.answer) {
        scoreRef.current += 1
        setScore(scoreRef.current)
        setFlash('ok')
      } else {
        setFlash('bad')
        tick(PENALTY)
      }
      window.setTimeout(() => setFlash(null), 250)
      draw(pool)
    },
    [card, over, draw, pool, tick],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key)
      if (n >= 1 && n <= choices.length) pick(choices[n - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choices, pick])

  if (!mode) {
    return (
      <div className="page">
        <h1>Hız Modu ⚡</h1>
        <p className="muted">
          {DURATION} saniyede olabildiğince çok doğru cevap. Her yanlış −{PENALTY} saniye. Her doğru 2 XP.
        </p>
        <div className="grid2">
          {MODES.map((m) => (
            <button key={m.key} className="tile" onClick={() => begin(m)}>
              <span className="tile-jp jp">{m.jp}</span>
              <b>{m.label}</b>
              <span className="muted small">🏆 Rekor: {api.p.best[m.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (over) {
    const best = api.p.best[mode.key] ?? 0
    return (
      <div className="page">
        <div className="result">
          <div className="result-emoji">{score >= best && score > 0 ? '🏆' : '⏱️'}</div>
          <h2>{score >= best && score > 0 ? 'Yeni rekor!' : 'Süre bitti!'}</h2>
          <div className="result-grid">
            <div><b>{score}</b><span>doğru</span></div>
            <div><b>{best}</b><span>rekor</span></div>
            <div><b>+{score * 2}</b><span>XP</span></div>
          </div>
          <button className="btn primary" onClick={() => begin(mode)}>Tekrar dene</button>
          <button className="btn ghost" onClick={() => setMode(null)}>Mod seç</button>
        </div>
      </div>
    )
  }

  return (
    <div className={`page speed ${flash ?? ''}`}>
      <div className="speed-top">
        <button className="icon-btn" onClick={() => setMode(null)} aria-label="Çık">✕</button>
        <span className={`timer ${time <= 10 ? 'low' : ''}`}>⏱ {time}s</span>
        <span className="score">✔ {score}</span>
      </div>
      <div className="bar"><div style={{ width: `${(time / DURATION) * 100}%` }} /></div>
      {card && (
        <div className="prompt">
          <div className={card.big ? 'prompt-big jp' : 'prompt-word jp'}>{card.prompt}</div>
          {card.sub && <div className="prompt-sub jp">{card.sub}</div>}
        </div>
      )}
      <div className="choices">
        {choices.map((c, n) => (
          <button key={c} className="choice" onClick={() => pick(c)}>
            <span className="key">{n + 1}</span>
            {c}
          </button>
        ))}
      </div>
    </div>
  )
}
