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
    title: 'N5 kelimelerinin yarısı + Irodori\'ye başla',
    detail: 'Her gün 5 yeni kelime. Japonya Vakfı\'nın ücretsiz Irodori kursu (irodori.jpf.go.jp) Japonya\'da yaşam ve iş için hazırlanmış.',
  },
  {
    key: 'jlpt-apply',
    when: 'Nisan 2027',
    title: 'JLPT Temmuz başvurusu',
    detail: 'Başvuru yerini ve ücretini jlpt.jp yurtdışı sınav listesinden ve JF Türkiye sayfasından kontrol et.',
  },
  {
    key: 'mext-2028',
    when: 'Mayıs 2027 (isteğe bağlı)',
    title: 'MEXT bursu: ücretsiz piyango bileti',
    detail: 'Sınavlar İngilizce olduğu için ana plan değil. Başvurmak ücretsiz; istersen dene, istemezsen geç.',
  },
  {
    key: 'onlisans',
    when: '2027 yazı (tahmini)',
    title: 'Elektrik önlisans diploması',
    detail: 'Diplomanı ve transkriptini al. Japonya\'da elektrik işinde çalışmak için mesleki altyapın bu.',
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
    detail: 'Aralık\'ın ilk pazarı. N4, Tokutei Ginou (Belirli Beceri) çalışma vizesi için şart olan seviye.',
    date: firstSunday(2027, 11),
  },
  {
    key: 'ssw-test',
    when: '2028 başı',
    title: 'İnşaat beceri sınavı: yer ve tarihi netleştir',
    detail:
      'Elektrik işi büyük ihtimalle "Lifeline / tesisat" (ライフライン・設備) sınavına giriyor. Sınav Japonca. Türkiye\'de yapılıp yapılmadığını ve Japonya\'da girme koşullarını jac-skill.or.jp\'den kontrol et.',
  },
  {
    key: 'n3',
    when: 'Temmuz 2028',
    title: 'JLPT N3',
    detail: 'Vize için şart değil ama iş bulmayı, maaşı ve oradaki hayatı çok kolaylaştırır.',
    date: firstSunday(2028, 6),
  },
]

const DAILY = [
  ['🇯🇵', 'Japonca', '15–20 dk: Günlük tekrar + 5 yeni kelime'],
  ['💬', 'Japonlarla sohbet', 'Haftada birkaç kez: Discord (JP/ENG Exchange, 多言語鯖) veya HelloTalk'],
  ['⚡', 'Meslek Japoncası', 'Haftada 2 gün: "Elektrik & Şantiye" destesi'],
]

export default function PlanView({ api }: Props) {
  const { p, toggleDone } = api
  const doneCount = STEPS.filter((s) => p.done[s.key]).length

  return (
    <div className="page">
      <h1>Japonya Planı 🗾</h1>
      <p className="muted">
        Hedef: Japoncayı JLPT ile belgelemek ve Tokutei Ginou vizesiyle Japonya'da elektrik alanında çalışmak. İngilizce şart değil.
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
        jlpt.jp (JLPT), jac-skill.or.jp (beceri sınavı) ve Adalet Bakanlığı göçmenlik sitesi (vize).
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
