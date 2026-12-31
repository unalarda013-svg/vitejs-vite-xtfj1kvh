import { Chess, type Move } from 'chess.js'
import './style.css'
import { comment } from './commentary'
import { OPENINGS, PLAYERS } from './players'
import { hear, setSound } from './sound'
import { Stage, type CameraMode } from './stage'
import type { Answer, Ask } from './worker'
import EngineWorker from './worker?worker&inline'

interface Saved { pair: [number, number]; score: [number, number]; draws: number; flip: boolean; moves: string[]; opening: number }
const KEY = 'satranc3d-v1'
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const san = (s: string) => s.replace(/[KQRBN]/g, (c) => ({ K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A' })[c]!)

let s: Saved = { pair: [0, 1], score: [0, 0], draws: 0, flip: false, moves: [], opening: 0 }
let game = new Chess()
let run = 0 // yeni maç başlayınca eski döngü kendini bırakır
let skipWait: (() => void) | null = null

function restore() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    if (!v || !PLAYERS[v.pair[0]] || !PLAYERS[v.pair[1]] || !OPENINGS[v.opening]) return false
    const g = new Chess()
    v.moves.forEach((m) => g.move(m))
    s = v
    return !g.isGameOver() && v.moves.length > 0
  } catch { return false }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* kayıt kapalı */ } }

const worker = new EngineWorker()
let askId = 0
const waiting = new Map<number, (a: Answer) => void>()
worker.onmessage = (e: MessageEvent<Answer>) => { waiting.get(e.data.id)?.(e.data); waiting.delete(e.data.id) }
const ask = (q: Omit<Ask, 'id'>) => new Promise<Answer>((done) => { waiting.set(++askId, done); worker.postMessage({ ...q, id: askId }) })

/** 0 = beyaz oynayan yarışmacının sırası */
const seat = (color: 'w' | 'b') => ((color === 'w') !== s.flip ? 0 : 1)
const player = (color: 'w' | 'b') => PLAYERS[s.pair[seat(color)]]

const points = (n: number) => (n % 1 ? (Math.floor(n) || '') + '½' : String(n))
function header() {
  for (const c of ['w', 'b'] as const) {
    $(c + '-name').textContent = player(c).name
    $(c + '-style').textContent = player(c).style
    $(c + '-score').textContent = points(s.score[seat(c)])
    $(c).classList.toggle('on', game.turn() === c && !game.isGameOver())
  }
}
function chance(white: number) {
  const p = Math.round(100 / (1 + Math.pow(10, -white / 400)))
  const shown = Math.max(1, Math.min(99, p))
  $('bar').style.width = shown + '%'
  $('odds').textContent = `Tahmini şans: ${player('w').name} %${shown}, ${player('b').name} %${100 - shown}`
}
function say(text: string, hot = false) {
  const el = $('call')
  el.textContent = text
  el.classList.toggle('hot', hot)
  el.getAnimations().forEach((a) => { a.cancel(); a.play() })
}
function ticker() {
  const box = $('moves')
  box.replaceChildren(...game.history().map((m, i, all) => {
    const e = document.createElement('span')
    e.textContent = (i % 2 ? '' : i / 2 + 1 + '. ') + san(m)
    if (i === all.length - 1) e.className = 'now'
    return e
  }))
  box.scrollLeft = box.scrollWidth
}

async function perform(stage: Stage, m: Move, mate: boolean) {
  const heavy = !!m.captured && 'qr'.includes(m.captured)
  const big = heavy || mate || !!m.promotion
  if (big || (m.captured && Math.random() < 0.5)) stage.closeUp(m.to, m.from, mate ? 9 : 3.2, big ? 0.5 : 0.66)
  stage.check(null)
  stage.mark(m)
  const hit = m.captured ? { square: m.isEnPassant() ? m.to[0] + m.from[1] : m.to, heavy } : undefined
  await stage.travel(m.from, m.to, m.piece === 'n', hit, () => hear(hit ? 'hit' : 'place'))
  if (m.promotion) await stage.promote(m.to, m.promotion)
  if (m.isKingsideCastle() || m.isQueensideCastle()) {
    const k = m.isKingsideCastle(), r = m.from[1]
    await stage.travel((k ? 'h' : 'a') + r, (k ? 'f' : 'd') + r, true, undefined, () => hear('place'))
  }
}

async function match(stage: Stage, resume: boolean) {
  const me = ++run
  const live = () => me === run
  $('result').hidden = true
  if (!resume) { s.moves = []; s.opening = Math.floor(Math.random() * OPENINGS.length) }
  game = new Chess()
  s.moves.forEach((m) => game.move(m))
  save(); header(); ticker()
  const [opening, line] = OPENINGS[s.opening], book = line.split(' ')
  const lost = game.history({ verbose: true }).filter((m) => m.captured).map((m) => ({ type: m.captured!, color: m.color === 'w' ? ('b' as const) : ('w' as const) }))
  chance(0)
  say(resume ? 'Maç kaldığı yerden sürüyor.' : `${player('w').name} beyaz, ${player('b').name} siyah. Taşlar diziliyor.`)
  const next = () => ask({ history: s.moves, skill: player(game.turn()).skill, forced: s.moves.length < book.length ? book[s.moves.length] : undefined })
  let answer = next(), white = 0
  await stage.setup(game.board().flat().filter((p) => !!p), lost)
  if (!live()) return
  await stage.wait(0.6)

  while (live() && !game.isGameOver() && s.moves.length < 240) {
    const a = await answer
    if (!live() || !a.uci) return
    const color = game.turn(), sign = color === 'w' ? 1 : -1, who = player(color), foe = player(color === 'w' ? 'b' : 'w')
    const m = game.move(a.uci)
    s.moves = [...s.moves, a.uci]
    if (!game.isGameOver()) answer = next() // taş yürürken rakip düşünmeye başlar
    const mate = game.isCheckmate()
    if (mate) stage.slow = 0.6
    await perform(stage, m, mate)
    if (!live()) return
    stage.slow = 1
    const now = mate ? sign * 1e5 : a.white, named = s.moves.length === book.length ? `Tahtada ${opening} var. Kitap burada bitti, artık kendi başlarına.` : null
    const hot = game.isCheck() || !!m.promotion || m.captured === 'q' || (now - white) * sign < -250
    say(comment(m, game, who.name, foe.name, white * sign, now * sign, named), hot)
    white = now
    chance(white); header(); ticker(); save()
    if (game.isCheck()) {
      const king = game.board().flat().find((p) => p?.type === 'k' && p.color === game.turn())!.square
      stage.check(king)
      if (!mate) { hear('check'); stage.closeUp(king, m.to, 2, 0.7) }
      else { hear('gasp'); await stage.topple(king, m.to); hear('cheer') }
    } else if (hot) hear('gasp')
    if (!live()) return
    await stage.wait(hot ? 1.7 : s.moves.length < book.length ? 0.45 : 1)
  }
  if (!live()) return

  await stage.wait(2.4) // devrilen şah görünsün
  if (!live()) return
  const winner = game.isCheckmate() ? (game.turn() === 'w' ? 'b' : 'w') : null
  if (winner) s.score[seat(winner)]++
  else { s.score[0] += 0.5; s.score[1] += 0.5; s.draws++ }
  const why = winner ? `${Math.ceil(s.moves.length / 2)} hamlede şah mat`
    : game.isStalemate() ? 'Pat' : game.isInsufficientMaterial() ? 'Mat edecek taş kalmadı' : game.isThreefoldRepetition() ? 'Aynı konum üç kez oluştu' : game.isDraw() ? '50 hamle kuralı' : '120 hamle doldu'
  if (!winner) say(`Berabere. ${why}.`)
  header()
  $('result-title').textContent = winner ? `${player(winner).name} kazandı` : 'Berabere'
  $('result-why').textContent = why
  $('result').hidden = false
  s.flip = !s.flip
  s.moves = []
  save()
  await Promise.race([stage.wait(12), new Promise<void>((r) => { skipWait = r })])
  if (live()) void match(stage, false)
}

const CAMERA: Record<CameraMode, string> = { auto: 'Kamera: yönetmen', free: 'Kamera: serbest', top: 'Kamera: üstten' }

function start() {
  let stage: Stage
  try { stage = new Stage($<HTMLCanvasElement>('stage')) } catch {
    say('Bu tarayıcı 3B görüntüyü açamadı. WebGL destekleyen bir tarayıcıyla dene.')
    return
  }
  const cam = $('camera')
  const showCam = () => { cam.textContent = CAMERA[stage.mode] }
  stage.onFree = showCam
  cam.onclick = () => { stage.mode = ({ auto: 'top', top: 'free', free: 'auto' } as const)[stage.mode]; showCam() }
  const pause = (v: boolean) => { stage.paused = v; $('pause').textContent = v ? 'Devam et' : 'Duraklat' }
  $('pause').onclick = () => pause(!stage.paused)
  $('speed').onclick = () => { stage.speed = stage.speed === 1 ? 2 : stage.speed === 2 ? 4 : 1; $('speed').textContent = `Hız: ${stage.speed}x` }
  let sound = false
  $('sound').onclick = () => { sound = setSound(!sound); $('sound').textContent = sound ? 'Sesi kapat' : 'Sesi aç' }
  $('next').onclick = () => skipWait?.()

  const dialog = $<HTMLDialogElement>('setup')
  const pickers = [$<HTMLSelectElement>('p0'), $<HTMLSelectElement>('p1')]
  pickers.forEach((el) => PLAYERS.forEach((p, i) => el.add(new Option(`${p.name}: ${p.style.toLocaleLowerCase('tr')}`, String(i)))))
  $('new').onclick = () => { pickers.forEach((el, i) => { el.value = String(s.pair[i]) }); dialog.showModal() }
  $('cancel').onclick = () => dialog.close()
  $('form').onsubmit = (e) => {
    e.preventDefault()
    const pair: [number, number] = [Number(pickers[0].value), Number(pickers[1].value)]
    const same = pair.join() === s.pair.join()
    s = { ...s, pair, score: same ? s.score : [0, 0], draws: same ? s.draws : 0, flip: same ? s.flip : false }
    dialog.close(); pause(false)
    void match(stage, false)
  }
  void match(stage, restore())
}
void document.fonts.load('600 20px "Barlow Condensed"').catch(() => null).then(start)
