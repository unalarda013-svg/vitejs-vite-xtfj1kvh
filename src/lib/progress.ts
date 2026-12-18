import { useCallback, useEffect, useState } from 'react'

/** Tek bir kartın aralıklı tekrar (Leitner) durumu */
export interface CardState {
  box: number // 0..6 — yükseldikçe daha seyrek sorulur
  due: number // bir sonraki tekrar zamanı (ms)
  seen: number
  wrong: number
}

export interface Progress {
  cards: Record<string, CardState>
  xp: number
  streak: number
  lastDay: string | null // en son çalışılan gün (YYYY-MM-DD)
  todayXp: number
  todayDay: string | null
  best: Record<string, number> // hız modu rekorları
  done: Record<string, boolean> // plan kontrol listesi
}

const KEY = 'nihongo-yolu-v1'
export const DAILY_GOAL = 100

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
// Kutuya göre bir sonraki tekrar aralığı
const INTERVALS = [0, 10 * MIN, 8 * HOUR, 1 * DAY, 3 * DAY, 7 * DAY, 21 * DAY]
export const MAX_BOX = INTERVALS.length - 1
export const LEARNED_BOX = 3

const empty: Progress = {
  cards: {},
  xp: 0,
  streak: 0,
  lastDay: null,
  todayXp: 0,
  todayDay: null,
  best: {},
  done: {},
}

export function dayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function yesterdayKey() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return dayKey(d)
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...empty, ...JSON.parse(raw) }
  } catch {
    /* bozuk kayıt: sıfırdan başla */
  }
  return empty
}

/** Bugün çalışılmadıysa ve dün de çalışılmadıysa seri kırılmıştır */
export function liveStreak(p: Progress) {
  if (p.lastDay === dayKey() || p.lastDay === yesterdayKey()) return p.streak
  return 0
}

export function todayXp(p: Progress) {
  return p.todayDay === dayKey() ? p.todayXp : 0
}

export function level(xp: number) {
  // Her seviye bir öncekinden biraz daha fazla XP ister
  let lvl = 1
  let need = 150
  let rest = xp
  while (rest >= need) {
    rest -= need
    lvl++
    need += 50
  }
  return { lvl, into: rest, need }
}

export function isDue(c: CardState | undefined, now = Date.now()) {
  return !!c && c.due <= now
}

export function useProgress() {
  const [p, setP] = useState<Progress>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(p))
    } catch {
      /* depolama kapalı: ilerleme sadece bu oturumda kalır */
    }
  }, [p])

  /** Bir kart cevaplandığında kutusunu günceller */
  const answer = useCallback((id: string, correct: boolean) => {
    setP((prev) => {
      const old = prev.cards[id] ?? { box: 0, due: 0, seen: 0, wrong: 0 }
      const box = correct ? Math.min(old.box + 1, MAX_BOX) : Math.max(0, old.box - 2)
      const next: CardState = {
        box,
        due: Date.now() + (correct ? INTERVALS[box] : 0),
        seen: old.seen + 1,
        wrong: old.wrong + (correct ? 0 : 1),
      }
      return { ...prev, cards: { ...prev.cards, [id]: next } }
    })
  }, [])

  /** XP ekler ve günlük seriyi günceller */
  const addXp = useCallback((amount: number) => {
    if (amount <= 0) return
    setP((prev) => {
      const today = dayKey()
      let streak = prev.streak
      if (prev.lastDay !== today) streak = prev.lastDay === yesterdayKey() ? prev.streak + 1 : 1
      const base = prev.todayDay === today ? prev.todayXp : 0
      return {
        ...prev,
        xp: prev.xp + amount,
        streak,
        lastDay: today,
        todayDay: today,
        todayXp: base + amount,
      }
    })
  }, [])

  const setBest = useCallback((key: string, score: number) => {
    setP((prev) => (score > (prev.best[key] ?? 0) ? { ...prev, best: { ...prev.best, [key]: score } } : prev))
  }, [])

  const toggleDone = useCallback((key: string) => {
    setP((prev) => ({ ...prev, done: { ...prev.done, [key]: !prev.done[key] } }))
  }, [])

  const reset = useCallback(() => setP(empty), [])

  return { p, answer, addXp, setBest, toggleDone, reset }
}

export type ProgressApi = ReturnType<typeof useProgress>
