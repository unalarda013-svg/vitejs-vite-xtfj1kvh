import { useCallback, useEffect, useRef, useState } from 'react'
import { makeChoices, type Question } from '../lib/cards'
import type { ProgressApi } from '../lib/progress'
import { speak } from '../lib/speech'

interface Props {
  title: string
  questions: Question[]
  api: ProgressApi
  onExit: () => void
  onRestart: () => void
}

const XP_CORRECT = 10

export default function Quiz({ title, questions, api, onExit, onRestart }: Props) {
  const [queue, setQueue] = useState<Question[]>(questions)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [stats, setStats] = useState({ right: 0, wrong: 0, xp: 0 })
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const retried = useRef(new Set<string>())
  const timer = useRef<number | undefined>(undefined)

  const q = queue[i]
  const finished = i >= queue.length

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const next = useCallback(() => {
    window.clearTimeout(timer.current)
    setPicked(null)
    setI((x) => x + 1)
  }, [])

  const choose = useCallback(
    (choice: string) => {
      if (!q || picked) return
      setPicked(choice)
      const ok = choice === q.answer
      api.answer(q.id, ok)
      if (q.speak) speak(q.speak)
      if (ok) {
        const c = combo + 1
        const gain = XP_CORRECT + (c >= 3 ? Math.min(c - 2, 5) * 2 : 0)
        setCombo(c)
        setBestCombo((b) => Math.max(b, c))
        setStats((s) => ({ ...s, right: s.right + 1, xp: s.xp + gain }))
        api.addXp(gain)
        timer.current = window.setTimeout(next, 900)
      } else {
        setCombo(0)
        setStats((s) => ({ ...s, wrong: s.wrong + 1 }))
        // Yanlış bilinen kart oturum sonunda bir kez daha sorulur
        if (!retried.current.has(q.id)) {
          retried.current.add(q.id)
          setQueue((qs) => [...qs, { ...q, isNew: false, choices: makeChoices(q, questions) }])
        }
      }
    },
    [q, picked, api, combo, next, questions],
  )

  // Klavye: 1-4 şık seçer, Enter/Boşluk devam eder
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished || !q) return
      const n = Number(e.key)
      if (!picked && n >= 1 && n <= q.choices.length) choose(q.choices[n - 1])
      else if (picked && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q, picked, finished, choose, next])

  if (finished) {
    const total = stats.right + stats.wrong
    const pct = total ? Math.round((stats.right / total) * 100) : 0
    const msg = pct >= 90 ? 'すごい！ Harikasın!' : pct >= 70 ? 'いいね！ Güzel gidiyor!' : 'がんばって！ Devam, tekrar ettikçe oturacak.'
    return (
      <div className="quiz">
        <div className="result">
          <div className="result-emoji">{pct >= 90 ? '🏆' : pct >= 70 ? '🎉' : '💪'}</div>
          <h2>{msg}</h2>
          <div className="result-grid">
            <div><b>{pct}%</b><span>doğruluk</span></div>
            <div><b>+{stats.xp}</b><span>XP</span></div>
            <div><b>{bestCombo}</b><span>en iyi kombo</span></div>
          </div>
          <button className="btn primary" onClick={onRestart}>Bir tur daha</button>
          <button className="btn ghost" onClick={onExit}>Bitir</button>
        </div>
      </div>
    )
  }

  const correct = picked === q.answer
  return (
    <div className="quiz">
      <div className="quiz-top">
        <button className="icon-btn" onClick={onExit} aria-label="Çık">✕</button>
        <div className="bar"><div style={{ width: `${(i / queue.length) * 100}%` }} /></div>
        <span className="quiz-count">{i + 1}/{queue.length}</span>
      </div>
      <div className="quiz-title">
        {title}
        {combo >= 3 && <span className="combo">🔥 {combo} kombo</span>}
      </div>

      <div className={`prompt ${picked ? (correct ? 'ok' : 'bad') : ''}`}>
        {q.isNew && <span className="tag-new">YENİ</span>}
        <div className={q.big ? 'prompt-big jp' : q.jpAnswer && !q.promptJp ? 'prompt-tr' : 'prompt-word jp'}>{q.prompt}</div>
        {q.sub && <div className="prompt-sub jp">{q.sub}</div>}
        {q.speak && !q.jpAnswer && (
          <button className="speak" onClick={() => speak(q.speak!)} aria-label="Dinle">🔊</button>
        )}
      </div>

      <div className="choices">
        {q.choices.map((c, n) => {
          let cls = 'choice'
          if (picked) {
            if (c === q.answer) cls += ' right'
            else if (c === picked) cls += ' wrong'
            else cls += ' dim'
          }
          return (
            <button key={c} className={`${cls} ${q.jpAnswer ? 'jp' : ''}`} onClick={() => choose(c)} disabled={!!picked}>
              <span className="key">{n + 1}</span>
              {c}
            </button>
          )
        })}
      </div>

      {picked && (
        <div className={`feedback ${correct ? 'ok' : 'bad'}`}>
          <div>
            {correct ? '正解！ Doğru!' : <>Doğrusu: <b className={q.jpAnswer ? 'jp' : ''}>{q.answer}</b></>}
            {q.reveal && <div className="reveal jp">{q.reveal}</div>}
            {!correct && <div className="hint">Bu kart turun sonunda tekrar gelecek.</div>}
          </div>
          {!correct && <button className="btn primary" onClick={next}>Devam</button>}
        </div>
      )}
    </div>
  )
}
