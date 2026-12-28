import { useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { type Color, type PieceSymbol, type Square } from 'chess.js'
import { LEVELS } from './engine'
import { load, NAMES, placeMen, reducer, replay, save, trSan, type Settings } from './game'
import { Piece } from './Piece'
import { play } from './sound'
import EngineWorker from './worker?worker&inline'

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const SIDE = { w: 'Beyaz', b: 'Siyah' }
const xy = (sq: string, flip: boolean) => {
  const x = sq.charCodeAt(0) - 97, y = 8 - Number(sq[1])
  return flip ? [7 - x, 7 - y] : [x, y]
}
const name = (x: number, y: number, flip: boolean) => ('abcdefgh'[flip ? 7 - x : x] + (flip ? y + 1 : 8 - y)) as Square
const time = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

function Choice<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {options.map(([v, text]) => (
        <button type="button" key={v} aria-pressed={v === value} onClick={() => onPick(v)}>{text}</button>
      ))}
    </fieldset>
  )
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, load)
  const { settings, moves, clocks, over, view, flipped } = state
  const [selected, setSelected] = useState<Square | null>(null)
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; x0: number; y0: number; again: boolean; moved: boolean } | null>(null)
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null)
  const [hint, setHint] = useState<{ uci: string; ply: number } | null>(null)
  const [thinking, setThinking] = useState(false)
  const [draft, setDraft] = useState<Settings | null>(null)
  const [sound, setSound] = useState(true)
  const board = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  const game = useMemo(() => replay(moves), [moves])
  const history = useMemo(() => game.history({ verbose: true }), [game])
  const ply = view ?? moves.length
  const men = useMemo(() => placeMen(history.slice(0, ply)), [history, ply])
  const last = history[ply - 1]
  const turn = game.turn()
  const finished = !!over || game.isGameOver()
  const winner: Color | null = over ? over.winner : game.isCheckmate() ? (turn === 'w' ? 'b' : 'w') : null
  const aiTurn = settings.mode === 'ai' && turn !== settings.human && !finished
  const canMove = !finished && !aiTurn && view === null
  const live = view === null
  const checkSq = last && /[+#]/.test(last.san) ? men.find((m) => m.type === 'k' && m.color !== last.color)?.square : undefined
  const targets = useMemo(() => (selected && canMove ? game.moves({ square: selected, verbose: true }) : []), [game, selected, canMove])

  useEffect(() => save(state), [state])

  useEffect(() => {
    if (!aiTurn) return
    const w = new EngineWorker()
    let timer = 0
    const start = performance.now()
    w.onmessage = (e: MessageEvent<string | null>) => {
      const uci = e.data
      if (uci) timer = window.setTimeout(() => dispatch({ type: 'move', uci, at: moves.length }), Math.max(0, 650 - (performance.now() - start)))
    }
    w.postMessage({ history: moves, level: settings.level })
    return () => { w.terminate(); clearTimeout(timer) }
  }, [aiTurn, moves, settings.level])

  useEffect(() => {
    if (!thinking) return
    const w = new EngineWorker()
    w.onmessage = (e: MessageEvent<string | null>) => {
      if (e.data) setHint({ uci: e.data, ply: moves.length })
      setThinking(false)
    }
    w.postMessage({ history: moves, level: 2 })
    return () => w.terminate()
  }, [thinking, moves])

  const ticking = settings.minutes > 0 && moves.length > 1 && !finished
  useEffect(() => {
    if (!ticking) return
    let t = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      dispatch({ type: 'tick', side: turn, ms: now - t })
      t = now
    }, 200)
    return () => clearInterval(id)
  }, [ticking, turn])

  const heard = useRef(moves.length)
  useEffect(() => {
    const grew = moves.length > heard.current
    heard.current = moves.length
    const m = history[history.length - 1]
    if (!sound || !grew || !m) return
    play(m.san.includes('#') ? 'end' : m.san.includes('+') ? 'check' : m.captured ? 'capture' : 'move')
  }, [history, moves.length, sound])

  useEffect(() => { const el = list.current; if (el) el.scrollTop = live ? el.scrollHeight : el.scrollTop }, [moves.length, live])
  useEffect(() => { if (draft) dialog.current?.showModal(); else dialog.current?.close() }, [draft])

  const tryMove = (from: Square, to: Square) => {
    const legal = game.moves({ square: from, verbose: true }).filter((m) => m.to === to)
    if (!canMove || !legal.length) return false
    if (legal[0].promotion) setPromo({ from, to })
    else dispatch({ type: 'move', uci: from + to, at: moves.length })
    setSelected(null)
    return true
  }
  const pick = (sq: Square) => {
    if (!canMove) return
    if (selected && selected !== sq && tryMove(selected, sq)) return
    setSelected(selected !== sq && game.get(sq)?.color === turn ? sq : null)
  }

  const point = (e: PointerEvent) => {
    const r = board.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width * 8, (e.clientY - r.top) / r.height * 8]
  }
  const squareAt = (x: number, y: number) => x >= 0 && y >= 0 && x < 8 && y < 8 ? name(Math.floor(x), Math.floor(y), flipped) : null
  const down = (e: PointerEvent) => {
    if (e.button || promo) return
    const [x, y] = point(e), sq = squareAt(x, y)
    if (!sq || !canMove) return
    if (game.get(sq)?.color === turn) {
      board.current!.setPointerCapture(e.pointerId)
      setDrag({ from: sq, x, y, x0: x, y0: y, again: selected === sq, moved: false })
      setSelected(sq)
    } else pick(sq)
  }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const [x, y] = point(e)
    setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x - drag.x0, y - drag.y0) > 0.15 })
  }
  const up = (e: PointerEvent) => {
    if (!drag) return
    const [x, y] = point(e), sq = squareAt(x, y)
    if (sq && sq !== drag.from) tryMove(drag.from, sq)
    else if (!drag.moved && drag.again) setSelected(null)
    setDrag(null)
  }
  const keys = (e: KeyboardEvent<HTMLButtonElement>, x: number, y: number) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (e.key === 'Escape') setSelected(null)
    if (!d) return
    e.preventDefault()
    board.current!.querySelectorAll<HTMLButtonElement>('.sq')[Math.max(0, Math.min(7, y + d[1])) * 8 + Math.max(0, Math.min(7, x + d[0]))].focus()
  }

  const reset = (s: Settings) => {
    dispatch({ type: 'new', settings: s })
    setSelected(null); setPromo(null); setHint(null); setThinking(false); setDraft(null)
  }
  const undo = () => { dispatch({ type: 'undo' }); setSelected(null); setPromo(null); setThinking(false) }

  let title = `Sıra ${turn === 'w' ? 'beyazda' : 'siyahta'}`
  let detail = game.inCheck() ? 'Şah! Şahını koru.' : `${Math.floor(moves.length / 2) + 1}. hamle`
  if (settings.mode === 'ai' && !finished) title = aiTurn ? `${LEVELS[settings.level].name} düşünüyor` : 'Sıra sende'
  if (winner) {
    title = settings.mode === 'ai' ? (winner === settings.human ? 'Kazandın!' : 'Bu sefer olmadı') : `${SIDE[winner]} kazandı`
    detail = over ? over.reason : 'Şah mat'
  } else if (finished) {
    title = 'Berabere'
    detail = game.isStalemate() ? 'Pat' : game.isInsufficientMaterial() ? 'Yetersiz taş' : game.isThreefoldRepetition() ? 'Üç kez tekrar' : '50 hamle kuralı'
  }
  if (!live) detail = `${ply}. yarım hamleye bakıyorsun`

  const strip = (c: Color) => {
    const taken = men.filter((m) => m.dead && m.color !== c).sort((a, b) => VALUE[a.type] - VALUE[b.type])
    const sum = (k: Color) => men.reduce((n, m) => n + (!m.dead && m.color === k ? VALUE[m.type] : 0), 0)
    const lead = sum(c) - sum(c === 'w' ? 'b' : 'w')
    const who = settings.mode === 'two' ? SIDE[c] : c === settings.human ? 'Sen' : `Bilgisayar, ${LEVELS[settings.level].name}`
    return (
      <div className={'strip' + (turn === c && !finished ? ' on' : '')}>
        <i className={'chip ' + c} />
        <b>{who}</b>
        <span className="taken">{taken.map((m) => <Piece key={m.id} type={m.type} color={m.color} />)}{lead > 0 && <em>+{lead}</em>}</span>
        {settings.minutes > 0 && <time className={clocks[c] < 20000 ? 'low' : ''}>{time(clocks[c])}</time>}
      </div>
    )
  }

  const boom = last?.captured ? xy(last.to, flipped) : null
  const arrow = hint && hint.ply === moves.length && live ? [xy(hint.uci.slice(0, 2), flipped), xy(hint.uci.slice(2, 4), flipped)] : null
  const mated = live && winner ? men.find((m) => m.type === 'k' && m.color !== winner) : undefined
  const [mx, my] = mated ? xy(mated.square, flipped) : [0, 0]
  const pairs = Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => i)

  return (
    <main>
      <header>
        <h1>Satranç</h1>
        <p className="status" role="status"><strong key={title}>{title}</strong><span>{detail}</span></p>
      </header>

      <section className="table" aria-label="Tahta">
        {strip(flipped ? 'w' : 'b')}
        <div className="frame">
          <div ref={board} className={'board' + (mated ? ' won' : '') + (drag?.moved ? ' dragging' : '')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
            {Array.from({ length: 64 }, (_, i) => {
              const x = i % 8, y = i >> 3, sq = name(x, y, flipped)
              const man = men.find((m) => !m.dead && m.square === sq)
              const target = targets.find((t) => t.to === sq)
              const cls = ['sq', (x + y) % 2 ? 'dark' : 'light', sq === selected && 'sel', last && (sq === last.from || sq === last.to) && 'last',
                sq === checkSq && 'check', target && (target.captured ? 'take' : 'go')].filter(Boolean).join(' ')
              return (
                <button key={i} type="button" className={cls} tabIndex={sq === (selected ?? 'e2') ? 0 : -1}
                  style={{ '--d': `${(mated ? Math.hypot(x - mx, y - my) : x + y) * 45}ms` } as CSSProperties}
                  aria-label={sq + (man ? `, ${SIDE[man.color].toLowerCase()} ${NAMES[man.type]}` : ', boş') + (target ? ', gidilebilir' : '')}
                  onClick={(e) => { if (e.detail === 0) pick(sq) }} onKeyDown={(e) => keys(e, x, y)}>
                  {x === 0 && <span className="rank">{sq[1]}</span>}{y === 7 && <span className="file">{sq[0]}</span>}
                </button>
              )
            })}
            {men.map((m) => {
              const held = drag?.moved && drag.from === m.square && !m.dead
              const [x, y] = held ? [drag.x - 0.5, drag.y - 0.5] : xy(m.square, flipped)
              const mover = live && last && !m.dead && m.square === last.to
              return (
                <div key={m.id} className={'man' + (m.dead ? ' dead' : '') + (held ? ' held' : '') + (canMove && m.color === turn ? ' mine' : '') + (mover ? ' mover' : '')}
                  style={{ transform: `translate(${x * 100}%, ${y * 100}%)`, '--d': `${(m.id.charCodeAt(0) - 97) * 45 + Number(m.id[1]) * 20}ms` } as CSSProperties}>
                  <div key={mover ? ply : 'still'} className={mover ? (m.type === 'n' ? 'hop' : 'slide') : m === mated ? 'fall' : ''}>
                    <Piece key={m.type} type={m.type} color={m.color} />
                  </div>
                </div>
              )
            })}
            {boom && live && <div key={ply} className="boom" style={{ left: `${boom[0] * 12.5}%`, top: `${boom[1] * 12.5}%` }}>
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--a': `${i * 36 + 12}deg`, '--r': `${80 + (i % 3) * 35}%` } as CSSProperties} />)}
            </div>}
            {arrow && <svg className="arrow" viewBox="0 0 8 8" aria-hidden="true">
              <defs><marker id="tip" viewBox="0 0 4 4" refX="2" refY="2" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L4 2L0 4z" /></marker></defs>
              <line x1={arrow[0][0] + 0.5} y1={arrow[0][1] + 0.5} x2={arrow[1][0] + 0.5} y2={arrow[1][1] + 0.5} pathLength={1} markerEnd="url(#tip)" />
            </svg>}
            {live && winner && (settings.mode === 'two' || winner === settings.human) && <div className="rain" aria-hidden="true">
              {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, '--d': `${(i * 131) % 1400}ms` } as CSSProperties} />)}
            </div>}
            {promo && <div className="promo" role="dialog" aria-label="Piyon terfisi" onPointerDown={(e) => e.stopPropagation()}>
              <p>Piyon neye dönüşsün?</p>
              {(['q', 'r', 'b', 'n'] as const).map((t) => (
                <button type="button" key={t} autoFocus={t === 'q'} onClick={() => { dispatch({ type: 'move', uci: promo.from + promo.to + t, at: moves.length }); setPromo(null) }}>
                  <Piece type={t} color={turn} />{NAMES[t]}
                </button>
              ))}
              <button type="button" className="cancel" onClick={() => setPromo(null)}>Vazgeç</button>
            </div>}
          </div>
        </div>
        {strip(flipped ? 'b' : 'w')}
      </section>

      <aside>
        <button type="button" className="primary" onClick={() => setDraft(settings)}>Yeni oyun</button>
        <div className="tools">
          <button type="button" onClick={undo} disabled={moves.length === 0 || (settings.mode === 'ai' && settings.human === 'b' && moves.length < 2)}>Geri al</button>
          <button type="button" onClick={() => setThinking(true)} disabled={!canMove || thinking}>{thinking ? 'Bakıyor' : 'İpucu'}</button>
          <button type="button" onClick={() => dispatch({ type: 'flip' })}>Çevir</button>
          <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? 'Ses açık' : 'Ses kapalı'}</button>
        </div>
        <h2>Hamleler</h2>
        <ol ref={list} className="moves">
          {pairs.map((i) => (
            <li key={i}>
              <span>{i + 1}.</span>
              {[2 * i, 2 * i + 1].map((n) => history[n] && (
                <button type="button" key={n} aria-current={ply === n + 1} onClick={() => dispatch({ type: 'view', ply: n + 1 })}>{trSan(history[n].san)}</button>
              ))}
            </li>
          ))}
          {!history.length && <li className="empty">İlk hamleyi bekliyor.</li>}
        </ol>
        <div className="tools nav">
          <button type="button" aria-label="Başa dön" disabled={ply === 0} onClick={() => dispatch({ type: 'view', ply: 0 })}>«</button>
          <button type="button" aria-label="Önceki hamle" disabled={ply === 0} onClick={() => dispatch({ type: 'view', ply: ply - 1 })}>‹</button>
          <button type="button" aria-label="Sonraki hamle" disabled={live} onClick={() => dispatch({ type: 'view', ply: ply + 1 })}>›</button>
          <button type="button" aria-label="Son hamle" disabled={live} onClick={() => dispatch({ type: 'view', ply: moves.length })}>»</button>
        </div>
        <button type="button" className="quiet" disabled={finished || !moves.length || aiTurn} onClick={() => dispatch({ type: 'resign', loser: turn })}>Terk et</button>
      </aside>

      <dialog ref={dialog} onClose={() => setDraft(null)} aria-labelledby="yeni">
        {draft && <form onSubmit={(e) => { e.preventDefault(); reset(draft) }}>
          <h2 id="yeni">Yeni oyun</h2>
          <Choice label="Rakip" value={draft.mode} options={[['ai', 'Bilgisayar'], ['two', 'Yan yana iki kişi']]} onPick={(mode) => setDraft({ ...draft, mode })} />
          {draft.mode === 'ai' && <>
            <Choice label="Seviye" value={draft.level} options={LEVELS.map((l, i) => [i, l.name])} onPick={(level) => setDraft({ ...draft, level })} />
            <Choice label="Senin rengin" value={draft.human} options={[['w', 'Beyaz'], ['b', 'Siyah']]} onPick={(human) => setDraft({ ...draft, human })} />
          </>}
          <Choice label="Süre (kişi başı)" value={draft.minutes} options={[[0, 'Süresiz'], [3, '3 dk'], [5, '5 dk'], [10, '10 dk']]} onPick={(minutes) => setDraft({ ...draft, minutes })} />
          <div className="end">
            <button type="button" className="quiet" onClick={() => setDraft(null)}>Vazgeç</button>
            <button type="submit" className="primary">Başla</button>
          </div>
        </form>}
      </dialog>
    </main>
  )
}
