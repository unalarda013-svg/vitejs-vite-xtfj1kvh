export type DeckId = 'ifade' | 'n5' | 'is'

export interface Word {
  id: string
  jp: string // yazılış (kanji varsa kanjili)
  kana: string // okunuş
  tr: string // Türkçe anlam
}

export interface Deck {
  id: DeckId
  title: string
  emoji: string
  desc: string
  words: Word[]
}

// [yazılış, okunuş, anlam]
type Raw = [string, string, string]

function build(prefix: string, rows: Raw[]): Word[] {
  return rows.map(([jp, kana, tr], i) => ({ id: `${prefix}${i}`, jp, kana, tr }))
}

const IFADE: Raw[] = [
  ['おはようございます', 'おはようございます', 'Günaydın'],
  ['こんにちは', 'こんにちは', 'Merhaba / İyi günler'],
  ['こんばんは', 'こんばんは', 'İyi akşamlar'],
  ['ありがとうございます', 'ありがとうございます', 'Teşekkür ederim'],
  ['すみません', 'すみません', 'Affedersiniz / Kusura bakmayın'],
  ['お願いします', 'おねがいします', 'Lütfen (rica ediyorum)'],
  ['初めまして', 'はじめまして', 'Tanıştığımıza memnun oldum (ilk tanışma)'],
  ['よろしくお願いします', 'よろしくおねがいします', 'Size güveniyorum / Memnun oldum (tanışma sonu)'],
  ['お疲れ様です', 'おつかれさまです', 'Kolay gelsin / Emeğine sağlık'],
  ['分かりました', 'わかりました', 'Anladım / Tamam'],
  ['分かりません', 'わかりません', 'Anlamıyorum / Bilmiyorum'],
  ['もう一度お願いします', 'もういちどおねがいします', 'Bir kez daha lütfen'],
  ['ゆっくり話してください', 'ゆっくりはなしてください', 'Lütfen yavaş konuşun'],
  ['大丈夫です', 'だいじょうぶです', 'Sorun yok / İyiyim'],
  ['いただきます', 'いただきます', 'Afiyet olsun (yemeğe başlarken)'],
  ['ごちそうさまでした', 'ごちそうさまでした', 'Yemek için teşekkürler (bitirince)'],
  ['失礼します', 'しつれいします', 'Müsaadenizle (odaya girerken/çıkarken)'],
  ['お先に失礼します', 'おさきにしつれいします', 'İzninizle, ben çıkıyorum (işten erken çıkarken)'],
]

const N5: Raw[] = [
  // insanlar
  ['人', 'ひと', 'insan, kişi'],
  ['私', 'わたし', 'ben'],
  ['友達', 'ともだち', 'arkadaş'],
  ['先生', 'せんせい', 'öğretmen'],
  ['学生', 'がくせい', 'öğrenci'],
  ['家族', 'かぞく', 'aile'],
  ['母', 'はは', '(kendi) annem'],
  ['父', 'ちち', '(kendi) babam'],
  ['子ども', 'こども', 'çocuk'],
  ['男', 'おとこ', 'erkek'],
  ['女', 'おんな', 'kadın'],
  ['名前', 'なまえ', 'isim'],
  // yerler
  ['日本', 'にほん', 'Japonya'],
  ['日本語', 'にほんご', 'Japonca'],
  ['トルコ', 'とるこ', 'Türkiye'],
  ['国', 'くに', 'ülke'],
  ['学校', 'がっこう', 'okul'],
  ['大学', 'だいがく', 'üniversite'],
  ['会社', 'かいしゃ', 'şirket'],
  ['仕事', 'しごと', 'iş, meslek'],
  ['家', 'いえ', 'ev'],
  ['部屋', 'へや', 'oda'],
  ['駅', 'えき', 'istasyon'],
  ['店', 'みせ', 'dükkân'],
  ['病院', 'びょういん', 'hastane'],
  // yiyecek
  ['水', 'みず', 'su'],
  ['お茶', 'おちゃ', 'çay (yeşil çay)'],
  ['ご飯', 'ごはん', 'pilav / yemek'],
  ['肉', 'にく', 'et'],
  ['魚', 'さかな', 'balık'],
  ['野菜', 'やさい', 'sebze'],
  // zaman
  ['朝', 'あさ', 'sabah'],
  ['昼', 'ひる', 'öğle'],
  ['夜', 'よる', 'gece'],
  ['今日', 'きょう', 'bugün'],
  ['明日', 'あした', 'yarın'],
  ['昨日', 'きのう', 'dün'],
  ['毎日', 'まいにち', 'her gün'],
  ['今', 'いま', 'şimdi'],
  ['時間', 'じかん', 'zaman, süre'],
  ['年', 'とし', 'yıl; yaş'],
  // eşyalar, doğa
  ['本', 'ほん', 'kitap'],
  ['車', 'くるま', 'araba'],
  ['電車', 'でんしゃ', 'tren'],
  ['お金', 'おかね', 'para'],
  ['電話', 'でんわ', 'telefon'],
  ['雨', 'あめ', 'yağmur'],
  ['天気', 'てんき', 'hava durumu'],
  ['山', 'やま', 'dağ'],
  ['川', 'かわ', 'nehir'],
  ['猫', 'ねこ', 'kedi'],
  ['犬', 'いぬ', 'köpek'],
  ['目', 'め', 'göz'],
  ['手', 'て', 'el'],
  ['口', 'くち', 'ağız'],
  // sayılar
  ['一', 'いち', 'bir (1)'],
  ['二', 'に', 'iki (2)'],
  ['三', 'さん', 'üç (3)'],
  ['四', 'よん', 'dört (4)'],
  ['五', 'ご', 'beş (5)'],
  ['六', 'ろく', 'altı (6)'],
  ['七', 'なな', 'yedi (7)'],
  ['八', 'はち', 'sekiz (8)'],
  ['九', 'きゅう', 'dokuz (9)'],
  ['十', 'じゅう', 'on (10)'],
  ['百', 'ひゃく', 'yüz (100)'],
  ['千', 'せん', 'bin (1.000)'],
  ['万', 'まん', 'on bin (10.000)'],
  // fiiller
  ['行く', 'いく', 'gitmek'],
  ['来る', 'くる', 'gelmek'],
  ['帰る', 'かえる', '(eve) dönmek'],
  ['食べる', 'たべる', 'yemek yemek'],
  ['飲む', 'のむ', 'içmek'],
  ['見る', 'みる', 'görmek, izlemek'],
  ['聞く', 'きく', 'dinlemek; sormak'],
  ['話す', 'はなす', 'konuşmak'],
  ['読む', 'よむ', 'okumak'],
  ['書く', 'かく', 'yazmak'],
  ['買う', 'かう', 'satın almak'],
  ['する', 'する', 'yapmak'],
  ['寝る', 'ねる', 'uyumak, yatmak'],
  ['起きる', 'おきる', 'uyanmak, kalkmak'],
  ['働く', 'はたらく', 'çalışmak (işte)'],
  ['勉強する', 'べんきょうする', 'ders çalışmak'],
  ['分かる', 'わかる', 'anlamak'],
  ['待つ', 'まつ', 'beklemek'],
  ['ある', 'ある', 'var olmak (cansız)'],
  ['いる', 'いる', 'var olmak (canlı)'],
  // sıfatlar
  ['大きい', 'おおきい', 'büyük'],
  ['小さい', 'ちいさい', 'küçük'],
  ['新しい', 'あたらしい', 'yeni'],
  ['古い', 'ふるい', 'eski'],
  ['高い', 'たかい', 'pahalı; yüksek'],
  ['安い', 'やすい', 'ucuz'],
  ['暑い', 'あつい', 'sıcak (hava)'],
  ['寒い', 'さむい', 'soğuk (hava)'],
  ['いい', 'いい', 'iyi'],
  ['悪い', 'わるい', 'kötü'],
  ['おいしい', 'おいしい', 'lezzetli'],
  ['楽しい', 'たのしい', 'eğlenceli'],
  ['忙しい', 'いそがしい', 'meşgul, yoğun'],
  ['難しい', 'むずかしい', 'zor'],
  ['易しい', 'やさしい', 'kolay'],
  ['好き', 'すき', 'sevilen, hoşa giden'],
  ['上手', 'じょうず', 'becerikli, usta'],
  ['元気', 'げんき', 'sağlıklı, enerjik'],
  // soru kelimeleri
  ['何', 'なに', 'ne?'],
  ['誰', 'だれ', 'kim?'],
  ['どこ', 'どこ', 'nerede? / neresi?'],
  ['いつ', 'いつ', 'ne zaman?'],
  ['いくら', 'いくら', 'ne kadar? (fiyat)'],
]

// Elektrik / şantiye işi — Japonya'da çalışma hedefi için
const IS: Raw[] = [
  ['電気', 'でんき', 'elektrik; ışık'],
  ['電圧', 'でんあつ', 'gerilim (voltaj)'],
  ['電流', 'でんりゅう', 'akım'],
  ['抵抗', 'ていこう', 'direnç'],
  ['電源', 'でんげん', 'güç kaynağı'],
  ['配線', 'はいせん', 'kablolama, tesisat'],
  ['電線', 'でんせん', 'elektrik teli/hattı'],
  ['ケーブル', 'けーぶる', 'kablo'],
  ['コンセント', 'こんせんと', 'priz'],
  ['スイッチ', 'すいっち', 'anahtar (düğme)'],
  ['ブレーカー', 'ぶれーかー', 'sigorta / devre kesici'],
  ['アース', 'あーす', 'topraklama'],
  ['照明', 'しょうめい', 'aydınlatma'],
  ['変圧器', 'へんあつき', 'transformatör'],
  ['停電', 'ていでん', 'elektrik kesintisi'],
  ['感電', 'かんでん', 'elektrik çarpması'],
  ['危険', 'きけん', 'tehlike'],
  ['安全', 'あんぜん', 'güvenlik'],
  ['注意', 'ちゅうい', 'dikkat'],
  ['現場', 'げんば', 'şantiye, saha'],
  ['工事', 'こうじ', 'inşaat/tesisat işi'],
  ['作業', 'さぎょう', 'iş, çalışma (operasyon)'],
  ['道具', 'どうぐ', 'alet'],
  ['手袋', 'てぶくろ', 'eldiven'],
  ['ヘルメット', 'へるめっと', 'baret, kask'],
  ['図面', 'ずめん', 'teknik çizim, proje'],
  ['点検', 'てんけん', 'bakım kontrolü'],
  ['確認', 'かくにん', 'kontrol, teyit'],
  ['修理', 'しゅうり', 'tamir'],
  ['交換', 'こうかん', 'değiştirme'],
  ['報告', 'ほうこく', 'rapor, bildirme'],
  ['休憩', 'きゅうけい', 'mola'],
]

export const DECKS: Deck[] = [
  { id: 'ifade', title: 'Hayatta Kalma İfadeleri', emoji: '🙇', desc: 'Selamlaşma, iş yeri nezaketi', words: build('f', IFADE) },
  { id: 'n5', title: 'JLPT N5 Kelimeleri', emoji: '🎯', desc: 'Sınavın temel kelimeleri', words: build('n', N5) },
  { id: 'is', title: 'Elektrik & Şantiye', emoji: '⚡', desc: 'Japonya\'da iş için meslek kelimeleri', words: build('w', IS) },
]

export function wordId(w: Word) {
  return `v:${w.id}`
}
