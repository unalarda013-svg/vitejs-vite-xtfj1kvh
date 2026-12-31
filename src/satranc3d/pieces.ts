import * as THREE from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { PieceSymbol } from 'chess.js'

type Geo = THREE.BufferGeometry
const place = (g: Geo, x: number, y: number, z: number, ry = 0, rz = 0) => { g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g }
const join = (parts: Geo[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
const ball = (r: number, y: number, x = 0, z = 0) => place(new THREE.SphereGeometry(r, 24, 16), x, y, z)

/** Torna: ortak kaide, sonra her taşın kendi gövde eğrisi. */
function turn(R: number, body: (p: THREE.Path) => void) {
  const p = new THREE.Path()
  p.moveTo(0.001, 0)
  p.lineTo(R * 0.96, 0)
  p.quadraticCurveTo(R, 0, R, 0.04)
  p.lineTo(R, 0.09)
  p.quadraticCurveTo(R, 0.13, R * 0.93, 0.13)
  p.quadraticCurveTo(R * 0.98, 0.21, R * 0.78, 0.23)
  p.lineTo(R * 0.74, 0.25)
  body(p)
  return new THREE.LatheGeometry(p.getPoints(10), 56)
}
const collar = (p: THREE.Path, r: number, y: number, h = 0.05) => {
  p.lineTo(r * 0.75, y)
  p.quadraticCurveTo(r * 1.08, y + h * 0.1, r, y + h * 0.6)
  p.quadraticCurveTo(r * 0.9, y + h, r * 0.6, y + h)
}

function knight() {
  const s = new THREE.Shape()
  s.moveTo(-0.23, 0.2)
  s.bezierCurveTo(-0.24, 0.45, 0.02, 0.5, 0.0, 0.76)   // göğüs
  s.bezierCurveTo(-0.06, 0.69, -0.14, 0.68, -0.21, 0.62) // çene
  s.bezierCurveTo(-0.27, 0.56, -0.35, 0.57, -0.36, 0.65) // ağız
  s.bezierCurveTo(-0.37, 0.74, -0.27, 0.86, -0.22, 0.97) // burun, alın
  s.bezierCurveTo(-0.19, 1.06, -0.13, 1.1, -0.09, 1.13)
  s.lineTo(-0.07, 1.27)                                  // kulak
  s.lineTo(0.02, 1.15)
  s.bezierCurveTo(0.24, 1.08, 0.34, 0.8, 0.28, 0.5)      // yele
  s.bezierCurveTo(0.26, 0.38, 0.25, 0.3, 0.25, 0.2)
  s.closePath()
  let head: Geo = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.035, bevelOffset: -0.02, bevelSegments: 5, curveSegments: 14 })
  head.translate(0, 0, -0.1)
  const a = head.attributes.position
  for (let i = 0; i < a.count; i++) { // burun ince, boyun dolgun
    const x = a.getX(i), y = a.getY(i)
    const slim = y > 0.55 ? 1 - Math.max(0, Math.min(1, (0.1 - x) / 0.45)) * 0.42 - Math.max(0, y - 1.05) * 1.6 : 1.2 - (y - 0.2) * 0.55
    a.setZ(i, a.getZ(i) * slim)
  }
  head.deleteAttribute('normal')
  head = toCreasedNormals(mergeVertices(head, 1e-4), 0.7)
  const parts: Geo[] = [turn(0.36, (p) => { p.quadraticCurveTo(0.27, 0.27, 0.001, 0.28) }), head]
  for (const z of [1, -1]) parts.push(ball(0.027, 0.95, -0.13, z * 0.125))
  for (let i = 0; i < 13; i++) { // yele boğumları
    const t = i / 12
    const g = new THREE.SphereGeometry(0.066, 14, 10)
    g.scale(1, 0.8, 0.9)
    parts.push(place(g, 0.1 + Math.sin(t * 2.3) * 0.19, 1.1 - t * 0.6, 0))
  }
  return join(parts)
}

function rook() {
  const parts: Geo[] = [turn(0.36, (p) => {
    p.quadraticCurveTo(0.2, 0.4, 0.2, 0.68)
    collar(p, 0.27, 0.7)
    p.lineTo(0.2, 0.76); p.lineTo(0.28, 0.83); p.lineTo(0.28, 0.93); p.lineTo(0.18, 0.93); p.lineTo(0.18, 0.86); p.lineTo(0.001, 0.86)
  })]
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Shape(), a = (i * Math.PI) / 3, w = 0.36
    s.absarc(0, 0, 0.28, a - w, a + w, false)
    s.absarc(0, 0, 0.18, a + w, a - w, true)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 8 })
    g.rotateX(-Math.PI / 2)
    parts.push(place(g, 0, 0.92, 0))
  }
  return join(parts)
}

function bishop() {
  const cut = new THREE.TorusGeometry(0.158, 0.014, 10, 48)
  cut.rotateX(Math.PI / 2)
  return join([
    turn(0.35, (p) => {
      p.quadraticCurveTo(0.12, 0.4, 0.115, 0.78)
      collar(p, 0.22, 0.79); collar(p, 0.17, 0.85, 0.04)
      p.lineTo(0.12, 0.91)
      p.bezierCurveTo(0.24, 0.98, 0.21, 1.14, 0.05, 1.29)
      p.lineTo(0.001, 1.3)
    }),
    ball(0.055, 1.33), place(cut, 0, 1.12, 0, 0, -0.5),
  ])
}

function queen() {
  const parts = [turn(0.39, (p) => {
    p.quadraticCurveTo(0.13, 0.45, 0.125, 0.98)
    collar(p, 0.25, 1.0); collar(p, 0.19, 1.06, 0.04)
    p.lineTo(0.13, 1.12)
    p.quadraticCurveTo(0.15, 1.3, 0.25, 1.42)
    p.lineTo(0.22, 1.43); p.quadraticCurveTo(0.14, 1.38, 0.12, 1.42)
    p.quadraticCurveTo(0.09, 1.5, 0.001, 1.52)
  }), ball(0.06, 1.55)]
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; parts.push(ball(0.042, 1.43, Math.cos(a) * 0.235, Math.sin(a) * 0.235)) }
  return join(parts)
}

function king() {
  const v = new THREE.BoxGeometry(0.075, 0.27, 0.07), h = new THREE.BoxGeometry(0.21, 0.075, 0.07)
  return join([turn(0.41, (p) => {
    p.quadraticCurveTo(0.15, 0.48, 0.14, 1.08)
    collar(p, 0.27, 1.1, 0.06); collar(p, 0.2, 1.17, 0.05)
    p.lineTo(0.14, 1.23)
    p.quadraticCurveTo(0.17, 1.42, 0.24, 1.52)
    p.quadraticCurveTo(0.22, 1.56, 0.18, 1.56)
    p.quadraticCurveTo(0.12, 1.65, 0.001, 1.66)
  }), place(v, 0, 1.78, 0), place(h, 0, 1.81, 0)])
}

const pawn = () => join([turn(0.31, (p) => {
  p.quadraticCurveTo(0.1, 0.35, 0.095, 0.56)
  collar(p, 0.19, 0.57)
  p.lineTo(0.001, 0.63)
}), ball(0.165, 0.76)])

export const pieceGeometry = (): Record<PieceSymbol, Geo> => ({ p: pawn(), n: knight(), b: bishop(), r: rook(), q: queen(), k: king() })
