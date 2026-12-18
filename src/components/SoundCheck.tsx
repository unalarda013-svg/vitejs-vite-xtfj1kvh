import { useState } from 'react'
import { hasJapaneseVoice, speak } from '../lib/speech'

type State = 'idle' | 'trying' | 'ok' | 'fail'

export default function SoundCheck() {
  const [state, setState] = useState<State>('idle')
  const [noJa, setNoJa] = useState(false)

  function test() {
    setState('trying')
    setNoJa(hasJapaneseVoice() === false)
    speak('こんにちは。にほんご、がんばって！', {
      onStart: () => setState('ok'),
      onFail: () => setState((s) => (s === 'ok' ? s : 'fail')),
    })
  }

  return (
    <section className="card sound">
      <div className="sound-row">
        <div>
          <b>🔊 Ses testi</b>
          <div className="muted small">
            {state === 'idle' && 'Sesi duyuyor musun? Bir dene.'}
            {state === 'trying' && 'Çalıyor… telefonun sesi açık mı?'}
            {state === 'ok' && (noJa ? 'Ses var ama Japonca ses paketi yok, telaffuz bozuk olabilir.' : 'Ses çalışıyor ✓')}
            {state === 'fail' && 'Ses çıkmadı. Aşağıdaki adımları dene.'}
          </div>
        </div>
        <button className="btn primary" onClick={test}>Dinle</button>
      </div>
      {(state === 'fail' || (state === 'ok' && noJa)) && (
        <div className="sound-help small">
          <p><b>Android:</b> Ayarlar → Sistem (veya Genel yönetim) → Diller ve giriş → <b>Metin okuma (TTS) çıkışı</b> → Motor: <b>Google Konuşma Hizmetleri</b> → ⚙️ → <b>Ses verilerini yükle</b> → <b>日本語 (Japonca)</b> indir.</p>
          <p><b>iPhone:</b> Ayarlar → Erişilebilirlik → <b>Seslendirilen İçerik</b> → Sesler → <b>Japonca</b> → bir ses (ör. Kyoko) indir.</p>
          <p>Sonra: telefonu <b>sessizden çıkar</b>, medya sesini aç, sayfayı kapatıp yeniden aç. Hâlâ olmazsa linki <b>Chrome</b> (Android) ya da <b>Safari</b> (iPhone) ile aç.</p>
        </div>
      )}
    </section>
  )
}
