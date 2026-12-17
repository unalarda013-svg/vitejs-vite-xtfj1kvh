import { daysUntil, firstSunday, fmt } from '../lib/dates'
import type { ProgressApi } from '../lib/progress'

interface Props {
  api: ProgressApi
}

interface Step {
  key: string
  when: string
  title: string
  detail: string
  date?: Date
}

const STEPS: Step[] = [
  {
    key: 'kana',
    when: 'Ocak 2027',
    title: 'Hiragana + Katakana tamam',
    detail: 'Kana sekmesinde iki alfabeyi de "iyi" (yeşil) seviyeye getir. Günde 15 dakika yeter.',
  },
  {
    key: 'n5-half',
    when: 'Mart 2027',
    title: 'N5 kelimelerinin yarısı',
    detail: 'Her gün 5 yeni kelime. Uygulamadaki listeyi bitirince Genki / Minna no Nihongo ile devam.',
  },
  {
    key: 'jlpt-apply',
    when: 'Nisan 2027',
    title: 'JLPT Temmuz başvurusu',
    detail: 'Başvurular genelde Nisan\'da Ankara Üniversitesi üzerinden açılır. Tarih ve ücreti oradan kontrol et.',
  },
  {
    key: 'mext-2028',
    when: 'Mayıs 2027',
    title: 'MEXT 2028 lisans bursu başvurusu',
    detail:
      'Japonya Büyükelçiliği (Ankara) duyurusunu takip et. Sınav İngilizce: matematik + fizik + İngilizce. Hazır hissetmesen de başvur, deneyim kazanırsın.',
  },
  {
    key: 'n5',
    when: 'Temmuz 2027',
    title: 'JLPT N5 sınavı (Ankara)',
    detail: 'Temmuz\'un ilk pazarı. İlk resmi belgen: MEXT mülakatında "Japonca çalışıyorum" demenin kanıtı.',
    date: firstSunday(2027, 6),
  },
  {
    key: 'n4',
    when: 'Aralık 2027',
    title: 'JLPT N4 sınavı',
    detail: 'Aralık\'ın ilk pazarı. N4, Tokutei Ginou (Belirli Beceri) çalışma vizesi için istenen seviye.',
    date: firstSunday(2027, 11),
  },
  {
    key: 'mext-2029',
    when: 'Mayıs 2028',
    title: 'MEXT 2029: asıl güçlü deneme',
    detail: 'Bu noktaya kadar İngilizce B2\'ye yakın, Japonca N4 olursa çok daha güçlü bir aday olursun.',
  },
]

const DAILY = [
  ['🇯🇵', 'Japonca', '15–20 dk: Günlük tekrar + 5 yeni kelime'],
  ['🇬🇧', 'İngilizce', '30 dk: MEXT sınavı ve mülakat İngilizce, hedef B2'],
  ['📐', 'Matematik / Fizik', 'Haftada 3 gün: lise konuları, MEXT geçmiş soruları'],
]

export default function PlanView({ api }: Props) {
  const { p, toggleDone } = api
  const doneCount = STEPS.filter((s) => p.done[s.key]).length

  return (
    <div className="page">
      <h1>Japonya Planı 🗾</h1>
      <p className="muted">
        Hedef: JLPT ile Japoncayı belgelemek, MEXT bursuyla ücretsiz okumak, olmazsa N4 ile çalışma vizesi.
        Tamamladıkça işaretle. ({doneCount}/{STEPS.length})
      </p>

      <section className="card">
        <h3>Her gün</h3>
        <ul className="daily">
          {DAILY.map(([e, t, d]) => (
            <li key={t}>
              <span className="daily-e">{e}</span>
              <div><b>{t}</b><div className="muted small">{d}</div></div>
            </li>
          ))}
        </ul>
      </section>

      <ol className="timeline">
        {STEPS.map((s) => {
          const left = s.date ? daysUntil(s.date) : null
          const done = !!p.done[s.key]
          return (
            <li key={s.key} className={done ? 'done' : ''}>
              <button className="check" onClick={() => toggleDone(s.key)} aria-label="Tamamlandı">
                {done ? '✓' : ''}
              </button>
              <div>
                <div className="tl-when">
                  {s.date ? fmt(s.date) : s.when}
                  {left !== null && left >= 0 && <span className="pill">{left} gün</span>}
                </div>
                <b>{s.title}</b>
                <div className="muted small">{s.detail}</div>
              </div>
            </li>
          )
        })}
      </ol>

      <p className="muted small">
        ⚠️ Tarihler geçmiş yılların düzenine göre hesaplandı. Kesin tarihleri her zaman resmi sayfalardan kontrol et:
        Japonya Büyükelçiliği (MEXT) ve Ankara Üniversitesi (JLPT).
      </p>

      <button
        className="btn ghost danger"
        onClick={() => {
          if (confirm('Tüm ilerleme, XP ve seri silinecek. Emin misin?')) api.reset()
        }}
      >
        İlerlemeyi sıfırla
      </button>
    </div>
  )
}
