import { memo } from 'react'
// People, drawn as nobody in particular: a head and two shoulders. A session is a circle of them.
const Person = ({ x, y, turn = 0, c, i }: { x: number; y: number; turn?: number; c: string; i: number }) => <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`}><g className={c} style={{ '--i': i, '--h': HUES[i % HUES.length] } as React.CSSProperties}><circle cy="-3.4" r="3.3" /><path d="M-5.6 6.4C-5.6 2.600-3.200 1-0 1S5.600 2.600 5.600 6.400Z" /></g></g>
const RINGS = [[15, 47], [24, 73]]
const HUES = ['#ff5a6e', '#fcb400', '#2fc46d', '#ff7a4d', '#19a0e8', '#fc9000', '#ef5a97', '#ffd45c']
const seats = RINGS.flatMap(([n, r], k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI + k * .13; return { x: Math.sin(a) * r, y: -Math.cos(a) * r, turn: (a * 180) / Math.PI } }))
/** The 39 people of the sample session, 23 of them women and girls, the same figures as in the record. */
export const Circle = memo(() => <g className="circle">{seats.map((s, i) => <Person key={i} {...s} i={i} c={(i * 23) % 39 < 23 ? 'w' : 'm'} />)}</g>)
/** One hundred women. The first n are marked. */
export const Hundred = ({ n }: { n: number }) => <svg className="hundred" viewBox="0 0 160 170" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => <Person key={i} x={8 + (i % 10) * 16} y={9 + Math.floor(i / 10) * 17} i={i} c={i < n ? 'yes' : 'no'} />)}</svg>
