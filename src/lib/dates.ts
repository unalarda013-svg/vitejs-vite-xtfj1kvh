/** Ayın ilk pazar günü (JLPT Temmuz ve Aralık'ın ilk pazarı yapılır) */
export function firstSunday(year: number, month: number) {
  const d = new Date(year, month, 1)
  d.setDate(1 + ((7 - d.getDay()) % 7))
  return d
}

export function daysUntil(d: Date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 86_400_000)
}

/** Bugünden sonraki ilk JLPT tarihi (Temmuz veya Aralık) */
export function nextJlpt(from = new Date()) {
  const y = from.getFullYear()
  const candidates = [firstSunday(y, 6), firstSunday(y, 11), firstSunday(y + 1, 6), firstSunday(y + 1, 11)]
  return candidates.find((d) => daysUntil(d) >= 0)!
}

export function fmt(d: Date) {
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}
