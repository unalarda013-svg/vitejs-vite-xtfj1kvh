import { think, type Skill } from '../satranc/engine'

export interface Ask { id: number; history: string[]; skill: Skill; forced?: string }
export interface Answer { id: number; uci: string | null; white: number }

self.onmessage = (e: MessageEvent<Ask>) => {
  const { id, history, skill, forced } = e.data
  const uci = forced ?? think(history, skill)?.uci ?? null
  // Yayındaki şans çubuğu, oyuncunun kendi görüşünden bağımsız ölçülür
  let white = 0
  if (uci) {
    const next = [...history, uci]
    const reply = think(next, { depth: 4, noise: 0, ms: 350 })
    white = (reply?.score ?? 0) * (next.length % 2 ? -1 : 1)
  }
  self.postMessage({ id, uci, white } satisfies Answer)
}
