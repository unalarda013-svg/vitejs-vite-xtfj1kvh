import { useState } from 'react'
import Home from './components/Home'
import KanaView from './components/KanaView'
import KanjiView from './components/KanjiView'
import PlanView from './components/PlanView'
import Quiz from './components/Quiz'
import SpeedView from './components/SpeedView'
import VocabView from './components/VocabView'
import { allCards, buildSession, type Card, type Question } from './lib/cards'
import { useProgress } from './lib/progress'

export type Tab = 'home' | 'kana' | 'kanji' | 'kelime' | 'hiz' | 'plan'

const TABS: { key: Tab; icon: string; label: string }[] = [
  { key: 'home', icon: '🏠', label: 'Ana' },
  { key: 'kana', icon: 'あ', label: 'Kana' },
  { key: 'kanji', icon: '漢', label: 'Kanji' },
  { key: 'kelime', icon: '語', label: 'Kelime' },
  { key: 'hiz', icon: '⚡', label: 'Hız' },
  { key: 'plan', icon: '🗾', label: 'Plan' },
]

interface Session {
  title: string
  pool: Card[]
  questions: Question[]
  n: number
}

export default function App() {
  const api = useProgress()
  const [tab, setTab] = useState<Tab>('home')
  const [session, setSession] = useState<Session | null>(null)

  const start = (title: string, pool: Card[]) =>
    setSession({ title, pool, questions: buildSession(pool, api.p), n: Date.now() })

  if (session) {
    return (
      <div className="app">
        <Quiz
          key={session.n}
          title={session.title}
          questions={session.questions}
          api={api}
          onExit={() => setSession(null)}
          onRestart={() => start(session.title, session.pool)}
        />
      </div>
    )
  }

  return (
    <div className="app">
      <main>
        {tab === 'home' && <Home p={api.p} go={setTab} onReview={() => start('Günlük Tekrar', allCards())} />}
        {tab === 'kana' && <KanaView p={api.p} start={start} />}
        {tab === 'kanji' && <KanjiView p={api.p} start={start} />}
        {tab === 'kelime' && <VocabView p={api.p} start={start} />}
        {tab === 'hiz' && <SpeedView api={api} />}
        {tab === 'plan' && <PlanView api={api} />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
            <span className="tab-icon jp">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
