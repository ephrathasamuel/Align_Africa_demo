import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as S from './store'
import { PLACES, ROAD, at, type Place } from './map'
import { Shapes, Wheel, Band, standAt } from './ground'
import { Circle, Hundred } from './circle'
import { Facts } from './field'
import { Usual } from './office'
import * as O from './org'
import { CodeStep } from './bigger'
import { ThemeButton, Icon, Num, State, toast, tr, setLang, chosen, LANGS } from './ui'

export const Mark = () => <a className="mark" href="#/" aria-label="alignAfrica, front page"><img src="./brand/logo-160.webp" width="52" height="52" alt="" /><span>alignAfrica</span></a>
/** Every desk opens on My day, the list of what waits for this person. */
export const homeOf = (_: S.Role) => 'home'
const TOOLS: Record<S.Role, [string, string, string]> = {
  officer: ['Count a session, with or without signal', 'Write down what people say, and bring the answer back', 'Send an activity report that is already filled in'],
  coordinator: ['See all three woredas on one map', 'Find the session nobody has planned', 'Answer the community in time'],
  reviewer: ['Compare each update with earlier sessions', 'Compare the record with the paper sheet', 'Follow the targets and explain each difference'],
  finance: ['See spending next to the time that has passed', 'Close a payment only with receipts and an approved session', 'Have the reasons ready before the partner asks'],
  reporting: ['Build the report from approved sessions only', 'Touch a number and see where it comes from', 'Know what is missing before it goes out'],
  director: ['See only what needs a director', 'Follow progress, money and community in one place', 'Sign the report or send it back'],
  admin: ['Give access and take it away', 'See who did what, and when', 'Settle what must be agreed before real use'],
}
/** Who stands at the door and still has to show the code. */
let door = ''
const enter = (p: S.Person) => { if (p.active && O.needsCode(p)) { door = p.id; if (!/^#\/enter/.test(location.hash)) location.hash = '#/enter'; dispatchEvent(new Event('door')); return } const no = O.enter(p.id); if (no) toast(no); else location.hash = '#/' + homeOf(p.role) }
const jobOf = (p: S.Person) => tr(S.ROLE[p.role]) + (p.role === 'officer' ? `, ${tr(S.db.sessions.find((s) => s.officer === p.id)?.woreda ?? S.desk.org.area[p.id] ?? '')}` : '')
export function People() {
  return <div className="people">{S.everyone().map((p) => <button key={p.id} onClick={() => enter(p)} disabled={!p.active}><b>{p.name}</b><span className="job">{jobOf(p)}</span><span>{tr(p.active ? TOOLS[p.role][0] : 'Access is switched off')}</span><Icon n="next" /></button>)}</div>
}
export function Enter() {
  standAt('semera'); const [who, ask] = useState(door), p = S.everyone().find((x) => x.id === who); useEffect(() => { const f = () => ask(door); addEventListener('door', f); return () => { removeEventListener('door', f); door = '' } }, [])
  return <div className="enter"><header className="top"><Mark /><a className="backlink" href="#/"><Icon n="back" />{tr('Front page')}</a><ThemeButton /></header>
    <main><Band t={tr('Who are you today?')} lede={tr('Touch a name to go in. Everyone sees only what their work needs. All names are samples.')} /><div className="langs" role="group" aria-label={tr('Language')}>{LANGS.map((l) => <button key={l.id} lang={l.id} aria-pressed={chosen() === l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div><People />{p && <CodeStep key={p.id} p={p} close={() => { door = ''; ask('') }} done={() => { door = ''; location.hash = '#/' + homeOf(p.role) }} />}<a className="wide" href="#/live"><b>{tr('Presenting this to someone?')}</b><span>{tr('Show the phone and the office side by side')}</span><Icon n="next" /></a><p className="fine">{tr('This is a demo, so there is no password here. Accounts that can change numbers, money or access show the second step.')}</p></main></div>
}

// ---- one real record of the sample data travels the road, one stop for each part of the text
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** On a phone the map has its own window on top and the text runs below it. */
const slim = () => matchMedia('(max-width:860px)').matches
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
function Land({ step }: { step: number }) {
  const svg = useRef<SVGSVGElement>(null), cam = useRef<SVGGElement>(null), road = useRef<SVGPathElement>(null), gone = useRef<SVGPathElement>(null), rec = useRef<SVGGElement>(null), now = useRef<number[] | null>(null), stops = useRef<Record<string, number>>({}), line = useRef<[number, number][]>([]), goal = useRef(step), long = useRef(1)
  const target = (n: number) => {
    const v = VIEWS[n], W = svg.current!.clientWidth, H = svg.current!.clientHeight, wide = W > 860, [x0, y0] = at(v.box[0], v.box[1]), [x1, y1] = at(v.box[2], v.box[3])
    // keep the places clear of the text and of the record card: above the card or beside it, whichever shows more
    const card = document.querySelector<HTMLElement>('.slip'), cw = card?.offsetWidth ?? 0, L = W * .46, R = W * .95, zoom = (f: { w: number; h: number }) => Math.min(f.w / (x1 - x0), f.h / (y1 - y0))
    const all = !wide ? [[1, 2, 6].includes(n) ? { x: W * .2, y: H * .3, w: W * .6, h: H * .3 } : { x: W * .16, y: H * .26, w: W * .68, h: H * .52 }] : !n ? [{ x: L, y: H * .09, w: R - L, h: H * .8 }] : [{ x: L, y: H * .12, w: R - L - cw - 20, h: H * .76 }]
    const free = all.reduce((a, b) => (zoom(b) > zoom(a) ? b : a)), k = zoom(free)
    return [(x0 + x1) / 2, (y0 + y1) / 2, Math.log(k), free.x + free.w / 2, free.y + free.h / 2, stops.current[v.stop]]
  }
  const put = (v: number[]) => {
    now.current = v; const k = Math.exp(v[2]); cam.current!.setAttribute('transform', `translate(${v[3]} ${v[4]}) scale(${k}) translate(${-v[0]} ${-v[1]})`)
    // Names, people and the record lie above the zooming land and only move: text inside a zoom is laid out again for every frame.
    const sx = (x: number) => (v[3] + k * (x - v[0])).toFixed(2), sy = (y: number) => (v[4] + k * (y - v[1])).toFixed(2)
    svg.current!.querySelectorAll<SVGGElement>('.keep').forEach((g) => g.setAttribute('transform', `translate(${sx(+g.dataset.x!)} ${sy(+g.dataset.y!)})`))
    const l = line.current, all = l.length - 1, f = Math.min(all, Math.max(0, (v[5] / long.current) * all)), i = Math.min(all - 1, Math.floor(f)), [px, py] = [0, 1].map((c) => l[i][c] + (l[i + 1][c] - l[i][c]) * (f - i)); rec.current!.setAttribute('transform', `translate(${sx(px)} ${sy(py)})`); gone.current!.style.strokeDasharray = `${v[5]} ${long.current}`; gone.current!.style.strokeWidth = String(4.5 / k)
  }
  useLayoutEffect(() => {
    const r = road.current!, all = r.getTotalLength(); long.current = all; line.current = Array.from({ length: 601 }, (_, i) => { const p = r.getPointAtLength((all * i) / 600); return [p.x, p.y] }); (Object.keys(PLACES) as Place[]).forEach((n) => { let best = 1e9; for (let i = 0; i <= 600; i++) { const p = line.current[i], d = Math.hypot(p[0] - PLACES[n][0], p[1] - PLACES[n][1]); if (d < best) { best = d; stops.current[n] = (all * i) / 600 } } })
    const ro = new ResizeObserver(() => put(target(goal.current))); ro.observe(svg.current!); put(target(goal.current)); return () => ro.disconnect()
  }, [])
  useEffect(() => {
    goal.current = step; if (slim() && !calm()) return // the finger moves the map, see below
    const a = now.current!, b = target(step); if (calm()) return put(b)
    let id = 0, t0 = 0; const time = 1100, go = (t: number) => { t0 ||= t; const f = Math.min(1, Math.max(0, (t - t0) / time)), e = f < .5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2; put(a.map((x, i) => x + (b[i] - x) * e)); if (f < 1) id = requestAnimationFrame(go) }
    id = requestAnimationFrame(go); return () => cancelAnimationFrame(id)
  }, [step])
  // Phone: the place in the story is read from the scroll, so the record travels with the finger and also travels back.
  useEffect(() => {
    if (calm()) return
    let id = 0, last = 0, at = -1, tops: number[] = [], views: number[][] = []
    const measure = () => { if (!slim()) return; tops = [...document.querySelectorAll<HTMLElement>('.beat')].slice(1).map((e) => e.getBoundingClientRect().top + scrollY); views = VIEWS.map((_, n) => target(n)); at = -1; go() }
    const want = () => tops.reduce((n, y) => { const u = Math.min(1, Math.max(0, (innerHeight * 1.02 - (y - scrollY)) / (innerHeight * .44))); return n + u * u * (3 - 2 * u) }, 0)
    const frame = (t: number) => {
      const w = want(), dt = Math.min(50, Math.max(0, t - last)); last = t; at = at < 0 ? w : at + (w - at) * (1 - Math.exp(-dt / 90)); if (Math.abs(w - at) < .0008) at = w
      const i = Math.min(views.length - 2, Math.floor(at)), f = at - i; put(views[i].map((x, k) => x + (views[i + 1][k] - x) * f)); id = at === w ? 0 : requestAnimationFrame(frame)
    }
    const go = () => { if (!id && slim() && tops.length) { last = performance.now(); id = requestAnimationFrame(frame) } }
    const ro = new ResizeObserver(measure); ro.observe(document.querySelector('.journey')!); ro.observe(svg.current!); addEventListener('scroll', go, { passive: true }); measure()
    return () => { ro.disconnect(); removeEventListener('scroll', go); cancelAnimationFrame(id) }
  }, [])
  const together = [0, 1, 2, 6].includes(step), river = at(40.62, 9.95), under = at(41.78, 11.05)
  return <svg ref={svg} className="land" role="img" aria-label="Simplified drawing of the road from Afambo in the Afar lowlands, through Asayita, Dubti and Semera, up to Addis Ababa. The Awash River runs beside it.">
    <g ref={cam}>
      <Shapes />
      <path d={ROAD} className="trace" pathLength={1} />
      <path d={ROAD} className="road" ref={road} /><path d={ROAD} className="gone" ref={gone} />
    </g>
      <g className="keep name water" data-x={under[0]} data-y={under[1]}><text y="16" textAnchor="middle" className={step === 2 || step === 6 ? '' : 'off'}>Lake Abbe</text></g>
      <g className="keep name water" data-x={river[0]} data-y={river[1]}><text x="18" y="8" className={step === 0 || step === 4 ? '' : 'off'}>Awash River</text></g>
      <g className={'keep gather' + (together ? '' : ' off') + (step === 6 ? ' home' : '')} data-x={PLACES.afambo[0]} data-y={PLACES.afambo[1]}><Circle /></g>
      {(Object.keys(PLACES) as Place[]).map((n) => { const [t, x, y, a] = n === 'afambo' && together ? (['Afambo', 0, innerWidth > 860 ? 122 : 74, 'middle'] as const) : NAMES[n], on = VIEWS[step].show.includes(n); return <g key={n} className={`keep name n-${n}${on ? '' : ' off'}`} data-x={PLACES[n][0]} data-y={PLACES[n][1]}><rect x="-6" y="-6" width="12" height="12" rx="3.5" /><text x={x} y={y} textAnchor={a}>{t}</text></g> })}
      <g ref={rec} className="rec"><rect x="-17" y="-20" width="34" height="40" rx="8" /><path d="M-8 -9H8M-8 -1H8M-8 7H1" /></g>
    </svg>
}
const one = () => { const l = S.seed().sessions, s = l.find((x) => x.id === 'S-09')!, kin = l.filter((x) => x.indicator === s.indicator && x.approvedAt); return { s, r: s.record!, kin, before: kin.filter((x) => x !== s).map((x) => x.record!.total), people: kin.reduce((n, x) => n + x.record!.total, 0), women: kin.reduce((n, x) => n + x.record!.women!, 0), l } }


// ---- what each person sees at that moment, made of the same parts as the real pages
function Scene({ n, d }: { n: number; d: ReturnType<typeof one> }) {
  const { s, r } = d, late = d.l.find((x) => S.statusOf(x) === 'missing')!, near = ['S-09', 'S-11', 'S-12'].map((id) => d.l.find((x) => x.id === id)!)
  if (n === 1) return <div className="shotpage why"><Hundred n={91} /><p><b>91 of 100</b>women in Afar</p></div>
  if (n === 6) { const mine = d.l.filter((x) => x.officer === s.officer && x.approvedAt); return <div className="shotphone"><p className="nosig">{S.personName(s.officer)}</p><p className="big">{mine.reduce((t, x) => t + x.record!.total, 0)}</p><h3>people you counted are in the partner report</h3><div className="ask"><b>The elders asked</b><p>Who reads the numbers we collect?</p></div><div className="ask back"><b>The answer</b><p>The partner reads them, after a second person has checked.</p></div></div> }
  if (n === 2) return <div className="shotphone"><p className="nosig">No signal</p><h3>School club session</h3><p>Afambo, site {s.site}</p><dl><div><dt>Total attendance</dt><dd>{r.total}</dd></div><div><dt>Women and girls</dt><dd>{r.women}</dd></div></dl><div className="share"><i style={{ width: `${(r.women! / r.total) * 100}%` }} /></div><p className="saved"><Icon n="check" />Saved on this phone</p></div>
  if (n === 3) return <div className="shotpage"><h3>Semera, project office</h3>{near.map((x) => <div key={x.id} className={'line' + (x === s ? ' fresh' : '')}><Num s={x === s ? { ...x, approvedAt: null } : x} size={44} /><span><b>{x.woreda}</b>{S.personName(x.officer)}</span><State plain st={x === s ? 'review' : S.statusOf(x)} /></div>)}<p className="fake">Remind {S.personName(late.officer)}</p></div>
  if (n === 4) return <div className="shotpage"><h3>Dawit checks session {S.num(s)}</h3><Facts r={r} /><Usual n={r.total} from={Math.min(...d.before)} to={Math.max(...d.before)} /><p className="fake">Approve {r.total} people</p></div>
  return <div className="shotpage report"><Wheel list={d.l}><b>{d.l.filter((x) => x.approvedAt).length}</b><span>of {d.l.length} sessions</span></Wheel><p><b>{d.people} people</b> in {d.kin.length} school clubs, {d.women} of them women and girls</p></div>
}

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
      <div className="deskcard"><svg viewBox={`${x - 46} ${y - 14} 60 40`} preserveAspectRatio="xMaxYMid slice" className="land" aria-hidden="true"><Shapes /><path d={ROAD} className="road" /><g className="here"><rect x={x - .62} y={y - .62} width="1.24" height="1.24" rx=".38" /></g></svg><div key={on}><p>{p.name}, {({ afambo: 'Afambo', semera: 'Semera', addis: 'Addis Ababa' } as Record<string, string>)[where]}</p><h3>{S.ROLE[on]}</h3><ul>{TOOLS[on].map((t) => <li key={t}><Icon n="check" />{t}</li>)}</ul><button className="btn red" onClick={() => enter(p)} disabled={!p.active}>Open this desk</button></div></div></div></section>
}

export function Landing() {
  const story = useRef<HTMLDivElement>(null), [step, set] = useState(0), [d] = useState(one), r = d.r
  useEffect(() => {
    // The text decides the step. The page scrolls as usual, nothing takes over the wheel.
    const parts = [...story.current!.querySelectorAll('.beat')], thin = matchMedia('(max-width:860px)'); let io: IntersectionObserver
    const watch = () => { io?.disconnect(); io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) set(parts.indexOf(e.target)) }), { rootMargin: thin.matches ? '-79% 0px -21% 0px' : '-55% 0px -45% 0px' }); parts.forEach((p) => io.observe(p)) }
    watch(); thin.addEventListener('change', watch); return () => { io.disconnect(); thin.removeEventListener('change', watch) }
  }, [])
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
      <div className="journey" ref={story}>
        <div className="stage"><Land step={step} /><i className={'shade' + (step ? ' on' : '')} /><div className={'slip' + (step ? ' on' : '')} aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className={n === step ? 'now' : ''}><Scene n={n} d={d} /></div>)}</div></div>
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
