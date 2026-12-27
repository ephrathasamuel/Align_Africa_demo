// The drawn land behind every page, and the wheel of sessions. Both are used on the front page and inside.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as S from './store'
import { PLACES, ROAD, RIVER, LAKE, PLAIN, HIGH_WEST, HIGH_EAST, type Place } from './map'
import { Num, url } from './ui'

export const Shapes = () => <>{HIGH_EAST.map((d, i) => <path key={i} d={d} className="high" />)}{HIGH_WEST.map((d, i) => <path key={i} d={d} className="high" />)}<path d={PLAIN} className="plain" /><path d={RIVER} className="river" /><path d={LAKE} className="lake" /></>
const NAME: Record<Place, string> = { afambo: 'Afambo', asayita: 'Asayita', dubti: 'Dubti', semera: 'Semera', addis: 'Addis Ababa' }
/** Where a person works. The band of each page shows that piece of the road. */
export const standsIn = (p: S.Person): Place => p.role === 'officer' ? ((S.db.sessions.find((s) => s.officer === p.id)?.woreda ?? 'Afambo').toLowerCase() as Place) : ['coordinator', 'finance'].includes(p.role) ? 'semera' : 'addis'
let here: Place = 'semera'
export const standAt = (p: Place) => { here = p }
export function Band({ t, lede, children }: { t: string; lede?: ReactNode; children?: ReactNode }) {
  const [x, y] = PLACES[here]
  return <div className="band"><svg viewBox={`${x - 78} ${y - 11} 100 22`} preserveAspectRatio="xMaxYMid slice" className={"land at-" + here} aria-hidden="true"><Shapes /><path d={ROAD} className="road" /><g className="here"><rect x={x - .62} y={y - .62} width="1.24" height="1.24" rx=".38" /><text x={x + 1.7} y={y - 1}>{NAME[here]}</text></g></svg>
    <div className="bandin"><h1>{t}</h1>{lede && <p className="lede">{lede}</p>}{children && <div className="row">{children}</div>}</div></div>
}

/** The three woredas on the land, each with its own sessions. Wide: at their place on the map. Narrow: as a list. */
export function FieldMap({ t, lede, page, on, children }: { t: string; lede: ReactNode; page: string; on: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [[W, H], size] = useState([0, 0]); useEffect(() => { const el = box.current!, r = new ResizeObserver(() => size([el.clientWidth, el.clientHeight])); r.observe(el); return () => r.disconnect() }, [])
  const wide = W >= 940, a = PLACES.dubti, b = PLACES.afambo, L = Math.max(W * .44, 430), k = wide ? Math.min((W - L - 225) / (b[0] - a[0]), 8.6) : 4.6, ox = wide ? L + 90 - a[0] * k : W - 60 - b[0] * k, oy = wide ? H / 2 + 10 - ((a[1] + b[1]) / 2) * k : 96 - ((a[1] + b[1]) / 2) * k
  return <div className={'band fieldmap' + (wide ? ' far' : '')} ref={box}>{W > 0 && <svg className="land" width={W} height={H} aria-hidden="true"><g transform={`translate(${ox} ${oy}) scale(${k})`}><Shapes /><path d={ROAD} className="road" /></g></svg>}
    <div className="bandin"><h1>{t}</h1><p className="lede">{lede}</p>{children && <div className="row">{children}</div>}</div>
    <div className="spots">{S.WOREDAS.map((w) => { const l = S.db.sessions.filter((s) => s.woreda === w), ok = l.filter((s) => s.approvedAt).length, [x, y] = PLACES[w.toLowerCase() as Place]
      return <section key={w} className={'spot ' + w.toLowerCase()} style={wide ? { left: x * k + ox, top: y * k + oy } : undefined}><h2>{w}</h2><div>{l.map((s) => <a key={s.id} href={url(page, s.id)} className={s.id === on ? 'on' : ''} title={S.titleOf(s)} aria-label={`Session ${S.num(s)}, ${S.titleOf(s)}, ${S.placeOf(s)}, ${S.STATUS[S.statusOf(s)]}`}><Num s={s} size={38} /></a>)}</div><p>{ok === l.length ? 'All approved' : `${ok} of ${l.length} approved`}</p></section> })}</div></div>
}

const HUES = ['#e5123c', '#fcb400', '#0c9a47', '#ff5a36', '#19a0e8', '#fc9000', '#c4185c', '#e0a100', '#3fae2a', '#1f7fd6', '#f04800', '#0aa07a']
/** One wedge for each planned session. It takes its colour when a second person has approved it. */
export function Wheel({ list, children }: { list: S.Session[]; children?: ReactNode }) {
  const n = list.length, gap = .035, p = (r: number, a: number) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`, done = list.filter((s) => s.approvedAt).length
  return <div className="wheel" role="img" aria-label={`${done} of ${n} sessions are approved`}><svg viewBox="-102 -102 204 204" aria-hidden="true">{list.map((s, i) => { const a = (i / n) * Math.PI * 2 + gap, b = ((i + 1) / n) * Math.PI * 2 - gap, st = S.statusOf(s); return <path key={s.id} className={'st-' + st} style={{ ['--h' as string]: HUES[i % HUES.length], ['--i' as string]: i }} d={`M${p(100, a)}A100 100 0 0 1 ${p(100, b)}L${p(57, b - .02)}A57 57 0 0 0 ${p(57, a + .02)}Z`} /> })}</svg><div aria-hidden="true">{children}</div></div>
}
