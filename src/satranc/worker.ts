import { bestMove } from './engine'

self.onmessage = (e: MessageEvent<{ history: string[]; level: number }>) => {
  self.postMessage(bestMove(e.data.history, e.data.level))
}
