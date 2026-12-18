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
    key: 'efset-1',
    when: 'Ocak 2027',
    title: 'İlk EF SET: İngilizce başlangıç noktan',
    detail: 'efset.org\'da ücretsiz, 50 dakika. Sonucu not et; her 3 ayda bir tekrar gir ve ilerlemeyi gör.',
  },
  {
    key: 'n5-half',
    when: 'Mart 2027',
    title: 'N5 kelimelerinin yarısı + Irodori\'ye başla',
    detail: 'Her gün 5 yeni kelime. Japonya Vakfı\'nın ücretsiz Irodori kursu (irodori.jpf.go.jp).',
  },
  {
    key: 'jlpt-apply',
    when: 'Nisan 2027',
    title: 'JLPT Temmuz başvurusu',
    detail: 'Başvuru yerini ve ücretini jlpt.jp yurtdışı sınav listesinden ve JF Türkiye sayfasından kontrol et.',
  },
  {
    key: 'n5',
    when: 'Temmuz 2027',
    title: 'JLPT N5 sınavı',
    detail: 'Temmuz\'un ilk pazarı. İlk resmi Japonca belgen.',
    date: firstSunday(2027, 6),
  },
  {
    key: 'n4',
    when: 'Aralık 2027',
    title: 'JLPT N4 sınavı',
    detail: 'Aralık\'ın ilk pazarı. Hâlâ okuldayken alırsın.',
    date: firstSunday(2027, 11),
  },
  {
    key: 'sube',
    when: 'Bahar 2028',
    title: 'Askerlik şubesine danış',
    detail: 'Mezuniyet sonrası celp zamanını, süreni ve dönem seçme imkânını sor. Askerliği gitmeden bitirmek en temiz yol.',
  },
  {
    key: 'onlisans',
    when: 'Yaz 2028',
    title: 'Elektrik önlisans diploması',
    detail: 'Diploma + transkript al. MEXT başvurusu için İngilizce tercümesini yeminli tercüman + noter ile yaptırırsın.',
  },
  {
    key: 'n3',
    when: 'Temmuz 2028',
    title: 'JLPT N3',
    detail: 'Askerlikten önce son büyük Japonca adımın.',
    date: firstSunday(2028, 6),
  },
  {
    key: 'askerlik',
    when: '2028–2029',
    title: 'Askerlik',
    detail: 'Telefon izin verdikçe kısa Japonca/İngilizce tekrarlar; unutmamak yeter, ilerleme şart değil.',
  },
  {
    key: 'mext-prep',
    when: 'Ocak–Nisan 2029',
    title: 'MEXT sınav hazırlığı',
    detail: 'studyinjapan.go.jp\'deki geçmiş İngilizce, Matematik ve Fizik sorularını çöz. Süre tutarak, cevap anahtarıyla kontrol et.',
  },
  {
    key: 'mext-2030',
    when: 'Mayıs 2029',
    title: 'MEXT 2030 lisans bursu başvurusu',
    detail: 'Japonya Büyükelçiliği (Ankara) duyurusunu Nisan\'dan itibaren her hafta kontrol et. Yazılı sınav ~Temmuz, mülakat ~Ağustos.',
  },
  {
    key: 'n2',
    when: 'Aralık 2029',
    title: 'JLPT N2',
    detail: 'MEXT sonucunu beklerken. Hazırlık yılında ve iş ararken büyük avantaj.',
    date: firstSunday(2029, 11),
  },
  {
    key: 'japonya',
    when: 'Nisan 2030',
    title: '🇯🇵 Japonya\'ya gidiş',
    detail: '1 yıl hazırlık + 4 yıl üniversite. Yedek kapı: kazanamazsan Tokutei Ginou (N4 + beceri sınavı) hâlâ açık.',
  },
]

const DAILY = [
  ['🇯🇵', 'Japonca', '15–20 dk: Günlük tekrar + 5 yeni kelime'],
  ['🇬🇧', 'İngilizce', '20 dk, baskısız: Japonlarla İngilizce sohbet, anime/dizi İngilizce altyazıyla'],
  ['💬', 'Japonlarla sohbet', 'Haftada birkaç kez: Discord (JP/ENG Exchange, 多言語鯖) veya HelloTalk'],
  ['📐', 'Matematik / Fizik', '2028\'den itibaren haftada 2–3 gün: lise konuları + MEXT geçmiş soruları'],
]

export default function PlanView({ api }: Props) {
  const { p, toggleDone } = api
  const doneCount = STEPS.filter((s) => p.done[s.key]).length

  return (
    <div className="page">
      <h1>Japonya Planı 🗾</h1>
      <p className="muted">
        Hedef: MEXT bursuyla 2030'da Japonya'da ücretsiz üniversite. İngilizce sadece giriş sınavında lazım; içeride her şey Japonca. Yedek: Tokutei Ginou.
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
        Japonya Büyükelçiliği (MEXT), jlpt.jp (JLPT), e-Devlet / askerlik şubesi (askerlik).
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
