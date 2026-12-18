import { useMemo } from 'react'
import { ALL_KANJI_GROUPS, allCards, countDue, countLearned, kanaCards, kanjiCards, vocabCards } from '../lib/cards'
import { daysUntil, fmt, nextJlpt } from '../lib/dates'
import { DAILY_GOAL, LEARNED_BOX, level, liveStreak, todayXp, type Progress } from '../lib/progress'
import type { Tab } from '../App'
import SoundCheck from './SoundCheck'
import { useInstall } from '../lib/install'

interface Props {
  p: Progress
  onReview: () => void
  go: (t: Tab) => void
}

const TIPS = [
  'Her gün 10 dakika, haftada bir 2 saatten çok daha etkilidir.',
  'Yanlış yapmak iyidir: yanlış bildiğin kart daha sık sorulur, beynin onu böyle kazır.',
  'Kelimeyi duyunca sesli tekrar et. Ağzın da öğrenmeli.',
  'İngilizce sadece MEXT kapısının anahtarı: içeri girince her şey Japonca. Her gün azıcık, baskısız.',
  'Japonlarla sohbet et: Discord veya HelloTalk\'ta haftada birkaç konuşma, dili en hızlı böyle oturtur.',
  'Anime izlerken tanıdık kelimeleri yakalamaya çalış: ありがとう, 分かった, 大丈夫...',
  'JLPT N5 için yaklaşık 800 kelime ve 100 kanji gerekiyor. Her gün 5 yeni kelime = 5 ayda tamam.',
]

export default function Home({ p, onReview, go }: Props) {
  const streak = liveStreak(p)
  const today = todayXp(p)
  const lv = level(p.xp)
  const { canInstall, install } = useInstall()
  const jlpt = nextJlpt()
  const days = daysUntil(jlpt)
  const tip = TIPS[new Date().getDate() % TIPS.length]

  const stats = useMemo(() => {
    const hira = kanaCards('hiragana', ['temel', 'dakuten', 'yoon'])
    const kata = kanaCards('katakana', ['temel', 'dakuten', 'yoon'])
    const words = vocabCards(['ifade', 'n5', 'is'], 'jp-tr')
    const kanji = kanjiCards(ALL_KANJI_GROUPS, 'anlam')
    return {
      due: countDue(allCards(), p),
      hira: [countLearned(hira, p, LEARNED_BOX), hira.length],
      kata: [countLearned(kata, p, LEARNED_BOX), kata.length],
      words: [countLearned(words, p, LEARNED_BOX), words.length],
      kanji: [countLearned(kanji, p, LEARNED_BOX), kanji.length],
    }
  }, [p])

  const goalPct = Math.min(100, (today / DAILY_GOAL) * 100)

  return (
    <div className="page">
      <header className="home-head">
        <div>
          <div className="hello jp">こんにちは！</div>
          <h1>Nihongo Yolu</h1>
        </div>
        <div className={`streak ${streak > 0 ? 'on' : ''}`}>
          🔥 <b>{streak}</b>
          <span>gün</span>
        </div>
      </header>

      <section className="card level-card">
        <div className="row">
          <span className="lvl">Seviye {lv.lvl}</span>
          <span className="muted">{p.xp} XP</span>
        </div>
        <div className="bar"><div style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
        <div className="row small">
          <span>Bugünkü hedef: {today}/{DAILY_GOAL} XP</span>
          <span>{goalPct >= 100 ? '✅ Tamam!' : `${DAILY_GOAL - today} XP kaldı`}</span>
        </div>
        <div className="bar goal"><div style={{ width: `${goalPct}%` }} /></div>
      </section>

      <button className="cta" onClick={onReview}>
        <span className="cta-main">
          {stats.due > 0 ? 'Günlük Tekrar' : 'Günün Dersi'}
          <small>{stats.due > 0 ? `${stats.due} kart seni bekliyor` : 'Yeni kartlar + zayıf noktalar'}</small>
        </span>
        <span className="cta-go">▶</span>
      </button>

      {canInstall && (
        <button className="btn install" onClick={install}>
          📲 Telefona ekle <span className="muted small">tek dokunuşla aç</span>
        </button>
      )}

      <section className="card countdown" onClick={() => go('plan')}>
        <div className="cd-num">{days}</div>
        <div>
          <b>gün kaldı: JLPT</b>
          <div className="muted small">{fmt(jlpt)} · Ankara</div>
        </div>
      </section>

      <div className="grid2">
        <button className="tile" onClick={() => go('kana')}>
          <span className="tile-jp jp">あ</span>
          <b>Hiragana</b>
          <Mini a={stats.hira[0]} b={stats.hira[1]} />
        </button>
        <button className="tile" onClick={() => go('kana')}>
          <span className="tile-jp jp">ア</span>
          <b>Katakana</b>
          <Mini a={stats.kata[0]} b={stats.kata[1]} />
        </button>
        <button className="tile" onClick={() => go('kelime')}>
          <span className="tile-jp jp">語</span>
          <b>Kelimeler</b>
          <Mini a={stats.words[0]} b={stats.words[1]} />
        </button>
        <button className="tile" onClick={() => go('kanji')}>
          <span className="tile-jp jp">漢</span>
          <b>Kanji</b>
          <Mini a={stats.kanji[0]} b={stats.kanji[1]} />
        </button>
        <button className="tile" onClick={() => go('hiz')}>
          <span className="tile-jp">⚡</span>
          <b>Hız Modu</b>
          <span className="muted small">60 saniye, rekor kır</span>
        </button>
        <button className="tile" onClick={() => go('plan')}>
          <span className="tile-jp">🗾</span>
          <b>Japonya Planı</b>
          <span className="muted small">JLPT, askerlik & MEXT 2030</span>
        </button>
      </div>

      <SoundCheck />

      <section className="card tip">💡 {tip}</section>
    </div>
  )
}

function Mini({ a, b }: { a: number; b: number }) {
  return (
    <>
      <span className="muted small">{a}/{b} öğrenildi</span>
      <div className="bar thin"><div style={{ width: `${(a / b) * 100}%` }} /></div>
    </>
  )
}
