import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as S from './store'
import { PLACES, ROAD, RIVER, LAKE, PLAIN, HIGH_EAST, HIGH_WEST, at, type Place } from './map'
import { Shapes, Wheel, Band, standAt } from './ground'
import { Circle, Hundred } from './circle'
import { Facts } from './field'
import { Usual } from './office'
import * as O from './org'
import * as W from './work'
import { CodeStep } from './bigger'
import { ThemeButton, Icon, Num, State, toast, tr, setLang, chosen, LANGS } from './ui'

export const Mark = () => <a className="mark" href="#/" aria-label="alignAfrica, front page"><img src="./brand/logo-160.webp" width="52" height="52" alt="" /><span>alignAfrica</span></a>
/** Every desk opens on My day, the list of what waits for this person. */
export const homeOf = (_: S.Role) => 'home'
const TOOLS: Partial<Record<S.Role, [string, string, string]>> = {
  officer: ['Count a session, with or without signal', 'Write down what people say, and bring the answer back', 'Send an activity report that is already filled in'],
  coordinator: ['See all three woredas on one map', 'Find the session nobody has planned', 'Answer the community in time'],
  reviewer: ['Compare each update with earlier sessions', 'Compare the record with the paper sheet', 'Follow the targets and explain each difference'],
  finance: ['See spending next to the time that has passed', 'Close a payment only with receipts and an approved session', 'Have the reasons ready before the partner asks'],
  reporting: ['Build the report from approved sessions only', 'Touch a number and see where it comes from', 'Know what is missing before it goes out'],
  director: ['See only what needs a director', 'Follow progress, money and community in one place', 'Sign the report or send it back'],
  admin: ['Give access and take it away', 'See who did what, and when', 'Settle what must be agreed before real use'],
}
/** The larger team, shown after the front page only. */
const MORE: Partial<Record<S.Role, string>> = { exec: 'See, decide and give work in every region', board: 'Read the overview and the report', manager: 'Lead the regions and help where work stops', merl: 'Look after targets and quality everywhere', finlead: 'Follow the money of all programmes', comms: 'Keep partners informed', gesi: 'Listen to what people ask', hr: 'See who works where and who has too much', logistics: 'Cars, roads and supplies', area: 'Lead one region and see only that region', project: 'Give work to the field workers and check it', worker: 'Do the tasks of today, with or without signal' }
/** Who stands at the door and still has to show the code. */
let door = ''
const enter = (p: S.Person) => { if (p.active && O.needsCode(p)) { door = p.id; if (!/^#\/enter/.test(location.hash)) location.hash = '#/enter'; dispatchEvent(new Event('door')); return } const no = O.enter(p.id); if (no) toast(no); else location.hash = '#/' + homeOf(p.role) }
const jobOf = (p: S.Person) => { const a = W.scopeOf(p); return tr(S.ROLE[p.role]) + (a.district ? `, ${tr(a.district)}` : W.REGIONAL.includes(p.role) ? `, ${a.region}` : '') }
const Door = ({ p }: { p: S.Person }) => <button onClick={() => enter(p)} disabled={!p.active}><b>{p.name}</b><span className="job">{jobOf(p)}</span><span>{tr(p.active ? TOOLS[p.role]?.[0] ?? MORE[p.role] ?? '' : 'Access is switched off')}</span><Icon n="next" /></button>
/** The front page shows the people of the pilot. */
export function People() { return <div className="people">{S.everyone().filter((p) => TOOLS[p.role]).map((p) => <Door key={p.id} p={p} />)}</div> }
/** The sign in page shows everybody, one office at a time. */
let place = 'Afar'
function Offices() {
  const [at, set] = useState(place), all = S.everyone().filter((p) => p.role !== 'exec'), l = all.filter((p) => W.scopeOf(p).region === (at === W.HEAD ? '' : at)), chief = S.everyone().filter((p) => p.role === 'exec')
  return <>{chief.map((p) => <button key={p.id} className="chiefdoor" onClick={() => enter(p)} disabled={!p.active}><Icon n="office" /><span><b>{tr('Executive office')}</b><span>{p.name}, {tr(S.ROLE[p.role])}. {tr(MORE.exec!)}</span></span><Icon n="next" /></button>)}
    <h2 className="sub">{tr('Choose an office')}</h2><div className="chips offices" role="group" aria-label={tr('Choose an office')}>{[W.HEAD, ...W.REGIONS.map((r) => r.id)].map((x) => <button key={x} aria-pressed={x === at} onClick={() => { place = x; set(x) }}>{x === W.HEAD ? tr(x) : x}<b>{all.filter((p) => W.scopeOf(p).region === (x === W.HEAD ? '' : x)).length}</b></button>)}</div>
    {at !== W.HEAD && <p className="lede">{tr(W.regionOf(at)!.focus)}</p>}<div className="people">{l.map((p) => <Door key={p.id} p={p} />)}</div></>
}
export function Enter() {
  standAt('semera'); const [who, ask] = useState(door), p = S.everyone().find((x) => x.id === who); useEffect(() => { const f = () => ask(door); addEventListener('door', f); return () => { removeEventListener('door', f); door = '' } }, [])
  return <div className="enter"><header className="top"><Mark /><a className="backlink" href="#/"><Icon n="back" />{tr('Front page')}</a><ThemeButton /></header>
    <main><Band t={tr('Who are you today?')} lede={tr('Touch a name to go in. Everyone sees only their own work and place. All names are samples.')} /><div className="langs" role="group" aria-label={tr('Language')}>{LANGS.map((l) => <button key={l.id} lang={l.id} aria-pressed={chosen() === l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div><Offices />{p && <CodeStep key={p.id} p={p} close={() => { door = ''; ask('') }} done={() => { door = ''; location.hash = '#/' + homeOf(p.role) }} />}<a className="wide" href="#/live"><b>{tr('Presenting this to someone?')}</b><span>{tr('Show the phone and the office side by side')}</span><Icon n="next" /></a><p className="fine">{tr('This is a demo, so there is no password here. Accounts that can change numbers, money or access show the second step.')}</p></main></div>
}

// ---- one real record of the sample data travels the road, one stop for each part of the text
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const NAMES: Record<Place, [string, number, number, 'start' | 'end' | 'middle']> = { afambo: ['Afambo', 0, -30, 'middle'], asayita: ['Asayita', 0, -20, 'middle'], dubti: ['Dubti', 14, 25, 'start'], semera: ['Semera', -26, 0, 'end'], addis: ['Addis Ababa', 0, -31, 'middle'] }
// place where the record stands, the corners the camera shows, the places with a name
const VIEWS: { stop: Place; box: [number, number, number, number]; show: Place[] }[] = [
  { stop: 'afambo', box: [38.5, 12.05, 41.95, 8.4], show: ['afambo', 'semera', 'addis'] },
  { stop: 'afambo', box: [41.0, 12.2, 42.7, 10.6], show: ['afambo'] },
  { stop: 'afambo', box: [41.34, 11.66, 41.9, 11.0], show: ['afambo', 'asayita'] },
  { stop: 'semera', box: [40.8, 12.0, 41.82, 11.25], show: ['afambo', 'semera'] },
  { stop: 'addis', box: [38.3, 12.0, 41.9, 8.3], show: ['afambo', 'semera', 'addis'] },
  { stop: 'addis', box: [38.2, 9.7, 39.7, 8.3], show: ['addis'] },
  { stop: 'afambo', box: [41.34, 11.66, 41.9, 11.0], show: ['afambo', 'asayita'] },
]
/** One flight from a place to the next: it rises, travels and comes down in a single movement (van Wijk and Nuij, smooth zooming and panning). `t` runs from 0 to 1. */
function flight(a: number[], b: number[], size: number) {
  const w0 = size / a[2], w1 = size / b[2], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), R = 1.25, R2 = R * R
  if (d < .01) return (t: number) => [a[0] + dx * t, a[1] + dy * t, size / (w0 * (w1 / w0) ** t)]
  const e = (w: number, sign: number) => { const q = (w1 * w1 - w0 * w0 + sign * R2 * R2 * d * d) / (2 * w * R2 * d); return Math.log(Math.sqrt(q * q + 1) - q) }, r0 = e(w0, 1), r1 = e(w1, -1), c = Math.cosh(r0)
  return (t: number) => { const s = r0 + (r1 - r0) * t, u = (w0 / (R2 * d)) * (c * Math.tanh(s) - Math.sinh(r0)); return [a[0] + dx * u, a[1] + dy * u, (size * Math.cosh(s)) / (w0 * c)] }
}
function Land({ step }: { step: number }) {
  const svg = useRef<HTMLDivElement>(null), paper = useRef<HTMLCanvasElement>(null), rec = useRef<SVGSVGElement>(null), move = useRef<(n: number) => void>(() => {}), first = useRef(step)
  // One place in the story, read from the scroll. The record goes with the reader, forwards and back, and never starts or stops by itself.
  useLayoutEffect(() => {
    const el = svg.current!, cv = paper.current!, g = cv.getContext('2d')!, still = calm(), keep = [...el.querySelectorAll<SVGSVGElement>('.keep')]
    const way = document.createElementNS('http://www.w3.org/2000/svg', 'path'); way.setAttribute('d', ROAD)
    const all = way.getTotalLength(), line = Array.from({ length: 601 }, (_, i) => { const p = way.getPointAtLength((all * i) / 600); return [p.x, p.y] }), stops = {} as Record<Place, number>
    for (const n of Object.keys(PLACES) as Place[]) { let best = 1e9; line.forEach((p, i) => { const d = Math.hypot(p[0] - PLACES[n][0], p[1] - PLACES[n][1]); if (d < best) { best = d; stops[n] = (all * i) / 600 } }) }
    const road = new Path2D(ROAD), river = new Path2D(RIVER), lake = new Path2D(LAKE), plain = new Path2D(PLAIN), high = [...HIGH_EAST, ...HIGH_WEST].map((d) => new Path2D(d))
    let W = 0, H = 0, dpr = 1, ink: Record<string, string> = {}, tops: number[] = [], views: number[][] = [], fly: ((t: number) => number[])[] = [], at1 = still ? first.current : -1, speed = 0, last = 0, id = 0
    const born = performance.now() + 500, TRACE = 2600
    const colours = () => { const c = getComputedStyle(el); ink = Object.fromEntries(['--high', '--hight', '--water', '--field'].map((k) => [k, c.getPropertyValue(k).trim()])) }
    const target = (n: number) => {
      const v = VIEWS[n], wide = W > 860, [x0, y0] = at(v.box[0], v.box[1]), [x1, y1] = at(v.box[2], v.box[3]), cw = document.querySelector<HTMLElement>('.slip')?.offsetWidth ?? 0, L = W * .46, R = W * .95
      // keep the places clear of the text and of the screen beside them
      const f = !wide ? ([1, 2, 6].includes(n) ? { x: W * .2, y: H * .3, w: W * .6, h: H * .3 } : { x: W * .16, y: H * .26, w: W * .68, h: H * .52 }) : !n ? { x: L, y: H * .09, w: R - L, h: H * .8 } : { x: L, y: H * .12, w: R - L - cw - 20, h: H * .76 }
      return [(x0 + x1) / 2, (y0 + y1) / 2, Math.min(f.w / (x1 - x0), f.h / (y1 - y0)), f.x + f.w / 2, f.y + f.h / 2, stops[v.stop]]
    }
    const draw = (p: number, t: number) => {
      const i = Math.max(0, Math.min(views.length - 2, Math.floor(p))), u = p - i, [cx, cy, k] = fly[i](u), [ox, oy, done] = [3, 4, 5].map((c) => views[i][c] + (views[i + 1][c] - views[i][c]) * u), tx = ox - k * cx, ty = oy - k * cy
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty); g.lineCap = 'round'
      const pen = (d: Path2D, c: string, px: number, a: number) => { g.strokeStyle = c; g.lineWidth = px; g.globalAlpha = a; g.stroke(d) }
      for (const d of high) { g.fillStyle = ink['--high']; g.globalAlpha = +ink['--hight']; g.fill(d); pen(d, '#a9c6ff', 1 / k, .2) }
      pen(plain, ink['--field'], 4, .32); pen(river, ink['--water'], 2.5 / k, 1); g.globalAlpha = 1; g.fillStyle = ink['--water']; g.fill(lake); pen(road, '#fff', 2.5 / k, .42)
      const f = (t - born) / TRACE; if (!still && f > 0 && f < 1) { g.setLineDash([all * (1 - (1 - Math.min(1, f / .7)) ** 3), all * 2]); pen(road, '#ffc21f', 3, f < .7 ? 1 : (1 - f) / .3) }
      if (done > .5) { g.lineCap = 'butt'; g.setLineDash([done, all * 2]); pen(road, '#ffc21f', 4.5 / k, 1) } g.setLineDash([]); g.globalAlpha = 1
      // Names, people and the record are layers of their own above the land, so they only move and are never painted again.
      const put = (e: SVGSVGElement, x: number, y: number) => { e.style.transform = `translate3d(${(tx + k * x).toFixed(2)}px,${(ty + k * y).toFixed(2)}px,0)` }; for (const e of keep) put(e, +e.dataset.x!, +e.dataset.y!)
      const q = Math.min(599.999, (done / all) * 600), m = Math.floor(q); put(rec.current!, line[m][0] + (line[m + 1][0] - line[m][0]) * (q - m), line[m][1] + (line[m + 1][1] - line[m][1]) * (q - m))
    }
    // A laptop has the text beside the map, a phone below it, so the journey fits another part of the scroll.
    const want = () => { const h = document.documentElement.clientHeight, [from, to] = W > 860 ? [.98, .12] : [1.02, .52]; return tops.reduce((n, y) => { const u = Math.min(1, Math.max(0, (from * h - (y - scrollY)) / ((from - to) * h))); return n + u * u * (3 - 2 * u) }, 0) }
    const frame = (t: number) => {
      id = 0; const w = want(), dt = Math.min(50, Math.max(0, t - last)) / 1000, stiff = W > 860 ? 13 : 18; last = t
      if (at1 < 0) at1 = w; else { const off = at1 - w, x = (speed + stiff * off) * dt, e = Math.exp(-stiff * dt); speed = (speed - stiff * x) * e; at1 = w + (off + x) * e }
      if (Math.abs(w - at1) < .0004 && Math.abs(speed) < .002) { at1 = w; speed = 0 }
      draw(Math.max(0, Math.min(views.length - 1, at1)), t); if (at1 !== w || t < born + TRACE) go(true)
    }
    const go = (on = false) => { if (still || id || !views.length) return; if (!on) last = performance.now(); id = requestAnimationFrame(frame) }, scrolled = () => go()
    const measure = () => {
      W = el.clientWidth; H = el.clientHeight; if (!W || !H) return; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      colours(); tops = [...document.querySelectorAll<HTMLElement>('.beat')].slice(1).map((e) => e.getBoundingClientRect().top + scrollY); views = VIEWS.map((_, n) => target(n)); fly = views.slice(1).map((v, i) => flight(views[i], v, Math.min(W, H)))
      if (!still && at1 < 0) at1 = want(); draw(Math.max(0, Math.min(views.length - 1, at1)), performance.now()); go()
    }
    const themed = () => { colours(); measure() }; move.current = (n) => { if (still && views.length) { at1 = n; draw(n, 0) } }
    const ro = new ResizeObserver(measure); ro.observe(document.querySelector('.journey')!); ro.observe(el); addEventListener('scroll', scrolled, { passive: true }); addEventListener('themed', themed); measure()
    return () => { ro.disconnect(); removeEventListener('scroll', scrolled); removeEventListener('themed', themed); cancelAnimationFrame(id) }
  }, [])
  useEffect(() => move.current(step), [step])
  const together = [0, 1, 2, 6].includes(step), river = at(40.62, 9.95), under = at(41.78, 11.05)
  return <><canvas ref={paper} aria-hidden="true" /><div ref={svg} className="land" role="img" aria-label="Simplified drawing of the road from Afambo in the Afar lowlands, through Asayita, Dubti and Semera, up to Addis Ababa. The Awash River runs beside it.">
      <svg className="keep name water" data-x={under[0]} data-y={under[1]}><text y="16" textAnchor="middle" className={step === 2 || step === 6 ? '' : 'off'}>Lake Abbe</text></svg>
      <svg className="keep name water" data-x={river[0]} data-y={river[1]}><text x="18" y="8" className={step === 0 || step === 4 ? '' : 'off'}>Awash River</text></svg>
      <svg className={'keep gather' + (together ? '' : ' off') + (step === 6 ? ' home' : '')} data-x={PLACES.afambo[0]} data-y={PLACES.afambo[1]}><Circle /></svg>
      {(Object.keys(PLACES) as Place[]).map((n) => { const [t, x, y, a] = n === 'afambo' && together ? (['Afambo', 0, innerWidth > 860 ? 122 : 74, 'middle'] as const) : NAMES[n], on = VIEWS[step].show.includes(n); return <svg key={n} className={`keep name n-${n}${on ? '' : ' off'}`} data-x={PLACES[n][0]} data-y={PLACES[n][1]}><rect x="-6" y="-6" width="12" height="12" rx="3.5" /><text x={x} y={y} textAnchor={a}>{t}</text></svg> })}
      <svg ref={rec} className="rec"><rect x="-17" y="-20" width="34" height="40" rx="8" /><path d="M-8 -9H8M-8 -1H8M-8 7H1" /></svg>
    </div></>
}
const one = () => { const l = S.seed().sessions, s = l.find((x) => x.id === 'S-09')!, kin = l.filter((x) => x.indicator === s.indicator && x.approvedAt); return { s, r: s.record!, kin, before: kin.filter((x) => x !== s).map((x) => x.record!.total), people: kin.reduce((n, x) => n + x.record!.total, 0), women: kin.reduce((n, x) => n + x.record!.women!, 0), l } }


// ---- what each person sees at that moment, made of the same parts as the real pages
const Scene = memo(function Scene({ n, d }: { n: number; d: ReturnType<typeof one> }) {
  const { s, r } = d, late = d.l.find((x) => S.statusOf(x) === 'missing')!, near = ['S-09', 'S-11', 'S-12'].map((id) => d.l.find((x) => x.id === id)!)
  if (n === 1) return <div className="shotpage why"><Hundred n={91} /><p><b>91 of 100</b>women in Afar</p></div>
  if (n === 6) { const mine = d.l.filter((x) => x.officer === s.officer && x.approvedAt); return <div className="shotphone"><p className="nosig">{S.personName(s.officer)}</p><p className="big">{mine.reduce((t, x) => t + x.record!.total, 0)}</p><h3>people you counted are in the partner report</h3><div className="ask"><b>The elders asked</b><p>Who reads the numbers we collect?</p></div><div className="ask back"><b>The answer</b><p>The partner reads them, after a second person has checked.</p></div></div> }
  if (n === 2) return <div className="shotphone"><p className="nosig">No signal</p><h3>School club session</h3><p>Afambo, site {s.site}</p><dl><div><dt>Total attendance</dt><dd>{r.total}</dd></div><div><dt>Women and girls</dt><dd>{r.women}</dd></div></dl><div className="share"><i style={{ width: `${(r.women! / r.total) * 100}%` }} /></div><p className="saved"><Icon n="check" />Saved on this phone</p></div>
  if (n === 3) return <div className="shotpage"><h3>Semera, project office</h3>{near.map((x) => <div key={x.id} className={'line' + (x === s ? ' fresh' : '')}><Num s={x === s ? { ...x, approvedAt: null } : x} size={44} /><span><b>{x.woreda}</b>{S.personName(x.officer)}</span><State plain st={x === s ? 'review' : S.statusOf(x)} /></div>)}<p className="fake">Remind {S.personName(late.officer)}</p></div>
  if (n === 4) return <div className="shotpage"><h3>Dawit checks session {S.num(s)}</h3><Facts r={r} /><Usual n={r.total} from={Math.min(...d.before)} to={Math.max(...d.before)} /><p className="fake">Approve {r.total} people</p></div>
  return <div className="shotpage report"><Wheel list={d.l}><b>{d.l.filter((x) => x.approvedAt).length}</b><span>of {d.l.length} sessions</span></Wheel><p><b>{d.people} people</b> in {d.kin.length} school clubs, {d.women} of them women and girls</p></div>
})

/** On a phone each screen comes in, and plays, when the reader reaches it. */
function Arrive({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [seen, see] = useState(false)
  useEffect(() => { const io = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { see(true); io.disconnect() } }, { rootMargin: '0px 0px -16% 0px', threshold: .15 }); io.observe(box.current!); return () => io.disconnect() }, [])
  return <div ref={box} className={'inline' + (seen ? ' now' : '')} aria-hidden="true">{children}</div>
}

/** The visitor tries to enter a wrong number. The answer comes from the same rules the office uses. */
function TryIt({ u }: { u: number[] }) {
  const [v, set] = useState('390'), [note, write] = useState(''), n = /^\d{1,5}$/.test(v.trim()) ? Number(v) : NaN, lo = u[0], hi = u.at(-1)!
  const [c, t, p] = isNaN(n) || n < 1 ? ['', 'Write a number', 'Any number of people you like.'] : n > 2000 ? ['no', 'Stopped at the phone', 'More than 2,000 people in one session cannot be saved.'] : n < S.SMALL ? ['hide', 'Never printed', `A group of ${n} could point to a person, so the report hides it.`] : S.isOdd(n, u) ? ['no', 'Somebody will ask', `School clubs here had ${lo} to ${hi} people. This one does not reach the partner before a person has checked it.`] : ['yes', 'This looks right', `School clubs here had ${lo} to ${hi} people. A second person still approves it.`]
  const top = Math.max(hi * 1.6, isNaN(n) ? 0 : Math.min(n, 2000)) * 1.06, pc = (x: number) => `${(x / top) * 100}%`, stop = S.hasContact(note)
  return <section className="part try" id="try" tabIndex={-1}><div className="two"><div><h2>Try to get a wrong number past it.</h2><p className="lede">You are in a school club in Afambo. How many people came?</p><div className="row quick" role="group" aria-label="Examples">{['39', '390', '3'].map((x) => <button key={x} aria-pressed={v === x} onClick={() => set(x)}>{x}</button>)}</div></div>
    <div className={'verdict ' + c}><label><span>People in the session</span><input inputMode="numeric" maxLength={5} value={v} onChange={(e) => set(e.target.value)} /></label><div className="scale" aria-hidden="true"><i style={{ left: pc(lo), width: pc(hi - lo) }} />{n > 0 && <b style={{ left: pc(Math.min(n, 2000)) }} />}</div><div aria-live="polite"><h3>{t}</h3><p>{p}</p></div>
      <label className="note"><span>Now write a note with a phone number in it</span><input value={note} maxLength={120} placeholder="Call the teacher on 0900 000 000" onChange={(e) => write(e.target.value)} /></label><p className={'noteback' + (stop ? ' stopped' : '')} aria-live="polite">{stop ? 'Stopped. A phone number or an email address never leaves the phone.' : note ? 'This note can be saved.' : 'It will not let you.'}</p></div></div></section>
}
const ROLES: S.Role[] = ['officer', 'coordinator', 'reviewer', 'finance', 'reporting', 'director', 'admin']
function Desks() {
  const [on, set] = useState<S.Role>('coordinator'), all = S.everyone(), p = all.find((x) => x.role === on && x.active && (on !== 'officer' || x.id === 'kedija')) ?? all.find((x) => x.role === on)!, where = { officer: 'afambo', coordinator: 'semera', finance: 'semera' }[on as string] ?? 'addis', [x, y] = PLACES[where as Place]
  return <section className="part desks" id="people" tabIndex={-1}><h2>Seven kinds of work. Seven desks.</h2><p className="lede">Each person opens the page and sees their own next step, nothing else.</p>
    <div className="pickdesk"><div role="group" aria-label="Choose a kind of work">{ROLES.map((r) => <button key={r} aria-pressed={r === on} onClick={() => set(r)}>{S.ROLE[r]}<Icon n="next" /></button>)}</div>
      <div className="deskcard"><svg viewBox={`${x - 46} ${y - 14} 60 40`} preserveAspectRatio="xMaxYMid slice" className="land" aria-hidden="true"><Shapes /><path d={ROAD} className="road" /><g className="here"><rect x={x - .62} y={y - .62} width="1.24" height="1.24" rx=".38" /></g></svg><div key={on}><p>{p.name}, {({ afambo: 'Afambo', semera: 'Semera', addis: 'Addis Ababa' } as Record<string, string>)[where]}</p><h3>{S.ROLE[on]}</h3><ul>{TOOLS[on]!.map((t) => <li key={t}><Icon n="check" />{t}</li>)}</ul><button className="btn red" onClick={() => enter(p)} disabled={!p.active}>Open this desk</button></div></div></div></section>
}

/** The map and the screens. The step lives here, so a new step does not work out the whole page again. */
function Stage({ d }: { d: ReturnType<typeof one> }) {
  const [step, set] = useState(0)
  useEffect(() => {
    // The text decides the step. The page scrolls as usual, nothing takes over the wheel.
    const parts = [...document.querySelectorAll('.journey .beat')], thin = matchMedia('(max-width:860px)'); let io: IntersectionObserver
    const watch = () => { io?.disconnect(); io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) set(parts.indexOf(e.target)) }), { rootMargin: thin.matches ? '-77% 0px -23% 0px' : '-42% 0px -58% 0px' }); parts.forEach((p) => io.observe(p)) }
    watch(); thin.addEventListener('change', watch); return () => { io.disconnect(); thin.removeEventListener('change', watch) }
  }, [])
  return <div className="stage"><Land step={step} /><i className={'shade' + (step ? ' on' : '')} /><div className={'slip' + (step ? ' on' : '')} aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className={n === step ? 'now' : ''}><Scene n={n} d={d} /></div>)}</div></div>
}
export function Landing() {
  const [d] = useState(one), r = d.r
  const jump = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); const el = document.getElementById(id)!; el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }) }
  const late = d.l.find((x) => S.statusOf(x) === 'missing')!, ok = d.l.filter((x) => x.approvedAt), club = [...d.before, r.total].sort((a, b) => a - b)
  const beats: [string, string, string][] = [
    ['Why they talk', 'In Afar, it happened to 91 of every 100 women.', 'Female genital mutilation, among women aged 15 to 49. In the whole of Ethiopia it was 65. Future4Binti answers with conversation, one session after another.'],
    ['Afambo', `${r.total} people came. Nobody wrote a name.`, 'Kedija counts the school club on her phone. There is no signal here, and it does not matter. The form asks for totals and has no place for a name.'],
    ['Semera', 'The office knows without calling.', `The signal returns and the record sends itself. Mahlet sees who has reported, and that one dialogue in ${late.woreda} is still missing.`],
    ['Addis Ababa', 'A second person looks before it counts.', `Dawit compares it with earlier school clubs of ${d.before.join(' and ')} people. If a number looks wrong he asks, and the answer stays with the record.`],
    ['The partner', 'Now it is a number you can sign.', 'Only approved sessions take their colour and enter the report. The open ones are named, never hidden.'],
    ['Afambo again', 'And the people who came hear back.', 'Kedija sees where her count went. She carries the answer home, so the next conversation can start with trust.'],
  ]
  return <div className="landing">
    <a className="skip" href="#people" onClick={jump('people')}>Skip to sign in</a>
    <header className="top"><Mark /><nav aria-label="Page"><a href="#why" onClick={jump('why')}>Why</a><a href="#story" onClick={jump('story')}>One record</a><a href="#try" onClick={jump('try')}>Try it</a><a href="#people" onClick={jump('people')}>The desks</a><a href="#safe" onClick={jump('safe')}>Safeguarding</a></nav><ThemeButton /><a className="btn" href="#/enter">Sign in</a></header>
    <main>
      <div className="journey">
        <Stage d={d} />
        <section className="beat first"><div><h1>{r.total} people sat down to talk in Afambo. Who will hear about it?</h1><p>Future4Binti works to end female genital mutilation and child marriage in three woredas of Afar. Here each session travels from the field to the partner report, and every name stays at home.</p><div className="row"><a className="btn red" href="#why" onClick={jump('why')}>Follow the {r.total}</a><a className="btn soft" href="#/enter">Open the demo</a></div><p className="fineprint">The people and sessions here are samples.</p></div></section>
        {beats.map(([w, h, t], i) => <section key={w} className="beat" id={['why', 'story'][i]} tabIndex={i < 2 ? -1 : undefined}><div><p className="where">{w}</p><h2>{h}</h2><p>{t}</p>{!i && <p className="fineprint">Survey of 2016, the newest we found for the region. <a href="https://www.unicef.org/ethiopia/stories/community-afar-join-forces-end-fgm" target="_blank" rel="noreferrer">Source: UNICEF Ethiopia</a></p>}<Arrive><Scene n={i + 1} d={d} /></Arrive></div></section>)}
      </div>
      <TryIt u={club} />
      <Desks />
      <section className="part safe" id="safe" tabIndex={-1}><div className="two"><div><h2>Some things it never asks.</h2><p className="lede">A record about these subjects can put a person at risk. The safest detail is the one nobody wrote down.</p><svg className="ring" viewBox="-86 -86 172 172" role="img" aria-label="A circle of 39 people. Only the number is kept."><Circle /><text y="13" textAnchor="middle">39</text></svg></div><dl><dt>Names</dt><dd>There is no field for a participant, only totals.</dd><dt>Cases</dt><dd>When feedback tells about harm, the form closes and sends the person to the safeguarding focal person.</dd><dt>Photos and location</dt><dd>Places are named by woreda and site number.</dd><dt>Small groups</dt><dd>Fewer than five people is never printed, and neither is a total that would give it away.</dd></dl></div></section>
      <section className="close"><div><h2>{ok.length} sessions are ready. Finish the last {d.l.length - ok.length} yourself.</h2><p>Hold the phone in Afar and the desk in Addis Ababa at the same time. Eight short steps, from no signal to a signed report.</p><div className="row"><a className="btn red" href="#/live">Play the whole story</a><a className="btn soft" href="#/enter">Choose a desk</a></div><p className="pilot">The proposal starts small: one project, 10 to 12 weeks. Then you decide to continue, change or stop.</p></div><Wheel list={d.l}><img src="./brand/logo-480.webp" alt="" width="240" height="240" loading="lazy" /></Wheel></section>
    </main>
    <footer><Mark /><p>Future4Binti pilot. Demo with sample data, everything stays in this browser. The map is a simplified drawing, not an official map.</p></footer>
  </div>
}
