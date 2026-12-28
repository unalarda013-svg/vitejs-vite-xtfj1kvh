import type { PieceSymbol } from 'chess.js'

const BASE = 'M22 91h56q1-10-9-13H31q-10 3-9 13z'
const BODY = 'M41 50c0 14-4 21-11 28h40c-7-7-11-14-11-28z'
const SHAPES: Record<PieceSymbol, string[]> = {
  p: [BASE, 'M42 48c0 14-5 22-12 30h40c-7-8-12-16-12-30z', 'M35 50q15-9 30 0q-15 6-30 0z', 'M50 18a14 14 0 1 0 .1 0z'],
  r: [BASE, 'M36 44l-5 34h38l-5-34z', 'M27 17h11v9h7v-9h10v9h7v-9h11v20l-8 8H35l-8-8z'],
  n: [BASE, 'M33 78c-1-15 16-21 15-32c-5 6-12 6-18 11c-6 3-13-4-9-10c5-9 9-19 18-25l1-12l11 8c20 3 28 27 21 60z'],
  b: [BASE, BODY, 'M34 52q16-9 32 0q-16 7-32 0z', 'M50 15c17 11 19 25 9 34H41c-10-9-8-23 9-34z', 'M50 7a5 5 0 1 0 .1 0z'],
  q: [BASE, 'M36 56l-6 22h40l-6-22z', 'M23 28l13 15l3-24l11 21l11-21l3 24l13-15l-9 30H32z', 'M23 21a4.5 4.5 0 1 0 .1 0zM39 11a4.5 4.5 0 1 0 .1 0zM61 11a4.5 4.5 0 1 0 .1 0zM77 21a4.5 4.5 0 1 0 .1 0z'],
  k: [BASE, 'M37 58l-7 20h40l-7-20z', 'M46 5h8v7h7v7h-7v10h-8V19h-7v-7h7z', 'M50 34c-4-9-23-9-24 5c0 9 6 14 8 21h32c2-7 8-12 8-21c-1-14-20-14-24-5z'],
}
const DETAIL: Partial<Record<PieceSymbol, string>> = {
  r: 'M36 45h28', n: 'M40 31h.1M55 27c9 8 11 20 9 34', b: 'M55 24l-8 13', q: 'M34 58h32', k: 'M35 59h30M50 36v14',
}

export function Piece({ type, color }: { type: PieceSymbol; color: 'w' | 'b' }) {
  return (
    <svg viewBox="0 0 100 100" className={'glyph ' + color} aria-hidden="true">
      {SHAPES[type].map((d) => <path key={d} d={d} />)}
      {DETAIL[type] && <path className="detail" d={DETAIL[type]} />}
    </svg>
  )
}
