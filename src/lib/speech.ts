let voice: SpeechSynthesisVoice | null = null

const isJa = (v: SpeechSynthesisVoice) => /^ja([-_]|$)/i.test(v.lang)

function pickVoice() {
  if (typeof speechSynthesis === 'undefined') return
  const voices = speechSynthesis.getVoices()
  voice = voices.find((v) => isJa(v) && /jp/i.test(v.lang)) ?? voices.find(isJa) ?? null
}

if (typeof speechSynthesis !== 'undefined') {
  pickVoice()
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

export function canSpeak() {
  return typeof speechSynthesis !== 'undefined'
}

/** Cihazda Japonca ses var mı (liste henüz yüklenmediyse null) */
export function hasJapaneseVoice(): boolean | null {
  if (!canSpeak()) return false
  pickVoice()
  if (voice) return true
  return speechSynthesis.getVoices().length ? false : null
}

/** Japonca metni cihazın sesiyle okur. Ses başlarsa onStart, başlamazsa onFail çağrılır. */
export function speak(text: string, cb?: { onStart?: () => void; onFail?: () => void }) {
  if (!canSpeak()) {
    cb?.onFail?.()
    return
  }
  pickVoice()
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  u.rate = 0.85
  if (voice) u.voice = voice
  let started = false
  u.onstart = () => {
    started = true
    cb?.onStart?.()
  }
  u.onerror = () => {
    if (!started) cb?.onFail?.()
  }
  if (cb?.onFail) setTimeout(() => !started && cb.onFail?.(), 2500)
  // Bazı Android tarayıcılarında cancel'dan hemen sonra konuşma düşüyor
  setTimeout(() => speechSynthesis.speak(u), 50)
}
