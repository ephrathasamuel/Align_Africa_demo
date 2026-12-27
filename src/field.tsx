import { useEffect, useRef, useState } from 'react'
import * as S from './store'
import { Band, FieldMap } from './ground'
import { PlanPage } from './roles'
import { Num, State, Story, Pick, Dialog, Field, Bad, Icon, go, run, url, tr, trDay, trPlace } from './ui'

const ORDER: S.Status[] = ['planned', 'missing', 'returned', 'review', 'approved']
const WORD: Record<S.Status, string> = { planned: 'Planned', missing: 'No update', returned: 'Question', review: 'In review', approved: 'Approved' }
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
const list = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`)
export function gaps() {
  const c = S.countOf, p = [c('review') && `${c('review')} ${c('review') > 1 ? 'wait' : 'waits'} for review`, c('returned') && `${c('returned')} ${c('returned') > 1 ? 'have' : 'has'} an open question`, c('missing') && `${c('missing')} ${c('missing') > 1 ? 'have' : 'has'} no update`, c('planned') && `${c('planned')} ${c('planned') > 1 ? 'are' : 'is'} still to come`].filter(Boolean) as string[]
  return p.length ? list(p) + '.' : 'Nothing holds the report back.'
}
function fact(s: S.Session) {
  const st = S.statusOf(s), n = s.receivedAt ? S.daysBetween(S.when(s.receivedAt), S.now()) : 0
  return st === 'missing' ? `${days(S.daysBetween(S.when(s.due), S.now()))} late` : st === 'planned' ? `Due ${S.short(s.due)}` : st === 'returned' ? `Waiting for ${S.personName(s.officer)}` : st === 'review' ? (n ? `Waiting ${days(n)}` : 'Arrived today') : s.record!.held ? `${s.record!.total} people` : 'Not held'
}
const Row = ({ s, page, on }: { s: S.Session; page: string; on: boolean }) => <a className="srow" href={url(page, s.id)} aria-current={on ? 'true' : undefined}><Num s={s} /><span className="who"><b>{S.titleOf(s)}</b><span>{S.placeOf(s)}, {S.personName(s.officer)}</span></span><State st={S.statusOf(s)} /><span className="fact">{fact(s)}</span><Icon n="next" /></a>

// ---- overview: every session stands in the column of its state and slides when somebody acts
export function Overview({ me, id }: { me: S.Person; id: string }) {
  const [planning, plan] = useState(false), all = S.db.sessions, d = S.daysLeft(), r = S.report(), act = (['missing', 'returned', 'review'] as const).flatMap((st) => all.filter((s) => S.statusOf(s) === st)), open = S.find(id)
  return <>
    <FieldMap page="field" on={id} t={`${S.countOf('approved')} of ${all.length} sessions are ready for the partner`} lede={<>{gaps()} {r?.status === 'shared' ? `The report was shared on ${S.long(r.sharedAt!)}.` : `The report is due ${S.long(S.partner().deadline)}, ${d < 0 ? `${days(-d)} ago` : d === 0 ? 'today' : `in ${days(d)}`}.`}</>}>{S.may(me, 'plan') && <button className="btn" onClick={() => plan(true)}>Plan a session</button>}</FieldMap>
    {me.role === 'director' && r?.status === 'sent' && <div className="notice act"><div><h2>Report version {r.version} waits for your decision</h2><p>{S.sum(r.lines, 'held')} of {S.sum(r.lines, 'planned')} sessions counted, sent by {S.personName(r.madeBy)}</p></div><a className="btn" href={url('report')}>Read the report</a></div>}
    <Board on={id} />
    {act.length > 0 && <><h2 className="sub">{me.role === 'director' ? 'What holds the report back' : 'Follow up'}</h2><div className="panel">{act.map((s) => <Row key={s.id} s={s} page="field" on={s.id === id} />)}</div></>}
    {open && <Side s={open} me={me} page="field" />}{planning && <PlanForm me={me} close={() => plan(false)} />}
  </>
}
function Board({ on }: { on: string }) {
  const box = useRef<HTMLDivElement>(null), [W, setW] = useState(0), D = 52, G = 9
  useEffect(() => { const el = box.current!, r = new ResizeObserver(() => setW(el.clientWidth)); r.observe(el); return () => r.disconnect() }, [])
  const wide = W >= 640, spot = new Map<string, [number, number]>(), cols: { st: S.Status; n: number; x: number; y: number; w: number; h: number }[] = []; let x = 0, y = 0, most = 2
  ORDER.forEach((st) => { const mine = S.db.sessions.filter((s) => S.statusOf(s) === st), w = wide ? (W / 6.6) * (st === 'approved' ? 2.6 : 1) : W, per = Math.max(1, Math.floor((w - 32 + G) / (D + G))), rows = Math.ceil(mine.length / per)
    mine.forEach((s, i) => spot.set(s.id, [x + 16 + (i % per) * (D + G), y + (wide ? 66 : 48) + Math.floor(i / per) * (D + G)])); const h = rows ? 54 + rows * (D + G) : 48; cols.push({ st, n: mine.length, x, y, w, h }); if (wide) { x += w; most = Math.max(most, rows) } else y += h })
  const H = wide ? 66 + most * (D + G) + 10 : y
  return <div className={'board' + (wide ? ' across' : '')} ref={box} style={{ height: H }} role="group" aria-label="Where every session is now">{W > 0 && <>{cols.map((c) => <div key={c.st} className={'col st-' + c.st} style={{ left: c.x, top: c.y, width: c.w, height: wide ? H : c.h }}><b>{c.n}</b> {c.st === 'approved' && c.w > 260 ? 'Approved, counts in the report' : WORD[c.st]}</div>)}
    {S.db.sessions.map((s) => { const p = spot.get(s.id)!; return <a key={s.id} href={url('field', s.id)} className={s.id === on ? 'on' : ''} style={{ transform: `translate(${p[0]}px,${p[1]}px)` }} title={`${S.titleOf(s)}, ${S.placeOf(s)}`} aria-label={`Session ${S.num(s)}, ${S.titleOf(s)}, ${S.placeOf(s)}, ${S.STATUS[S.statusOf(s)]}`}><Num s={s} size={D} /></a> })}</>}</div>
}

export function Plan({ me }: { me: S.Person }) { const [planning, plan] = useState(false); return <><PlanPage add={() => plan(true)} />{planning && <PlanForm me={me} close={() => plan(false)} />}</> }

// ---- all sessions, searchable
export function Sessions({ me, id }: { me: S.Person; id: string }) {
  const [only, set] = useState<S.Status | ''>(''), [find, look] = useState(''), [planning, plan] = useState(false), q = find.trim().toLowerCase(), open = S.find(id)
  const l = S.db.sessions.filter((s) => (!only || S.statusOf(s) === only) && `${s.id} ${S.titleOf(s)} ${S.placeOf(s)} ${S.personName(s.officer)}`.toLowerCase().includes(q)).sort((a, b) => (a.day < b.day ? 1 : -1))
  return <><Band t="Sessions" lede={`${S.long(S.db.from)} to ${S.long(S.db.to)}`}>{S.may(me, 'plan') && <button className="btn" onClick={() => plan(true)}>Plan a session</button>}</Band>
    <div className="find"><Icon n="search" /><input type="search" value={find} onChange={(e) => look(e.target.value)} aria-label="Find by place, person or number" placeholder="Find by place, person or number" /></div>
    <div className="chips" role="group" aria-label="Show">{(['', ...ORDER] as const).map((st) => <button key={st} aria-pressed={only === st} onClick={() => set(st)}>{st ? S.STATUS[st] : 'All'} <b>{st ? S.countOf(st) : S.db.sessions.length}</b></button>)}</div>
    <div className="panel">{l.length ? l.map((s) => <Row key={s.id} s={s} page="sessions" on={s.id === id} />) : <p className="none">No session fits. Clear the search or choose All.</p>}</div>
    {open && <Side s={open} me={me} page="sessions" />}{planning && <PlanForm me={me} close={() => plan(false)} />}</>
}

export const Head = ({ s }: { s: S.Session }) => <div className="shead"><Num s={s} size={62} /><div><h2>{S.titleOf(s)}</h2><p>{S.placeOf(s)}, {S.personName(s.officer)}</p><p className="fine">Planned {S.short(s.day)}, update due {S.short(s.due)}</p><State st={S.statusOf(s)} /></div></div>
export const Facts = ({ r }: { r: S.Rec }) => <div className="facts">{r.held ? <><p className="figure"><b>{r.total}</b><span>people, {r.women != null ? `${r.women} women and girls` : 'women and girls not counted'}</span></p>{r.women != null && r.total > 0 && <Share n={r.total} w={r.women} />}<p className="fine">Held on {S.long(r.date)}</p></> : <p className="figure"><b>Not held</b></p>}{r.note && <blockquote>{r.note}</blockquote>}</div>
export const Share = ({ n, w }: { n: number; w: number }) => <div className="share" aria-hidden="true"><i style={{ width: `${Math.min(100, (w / Math.max(1, n)) * 100)}%` }} /></div>

function Side({ s, me, page }: { s: S.Session; me: S.Person; page: string }) {
  const st = S.statusOf(s), officers = S.db.people.filter((p) => p.role === 'officer' && p.active), close = () => go(page), ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.focus({ preventScroll: true }); const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [s.id])
  return <aside className="side" ref={ref} tabIndex={-1} aria-label={`Session ${S.num(s)}`}><button className="backlink" onClick={close}><Icon n="back" />Back to all sessions</button><Head s={s} />
    {s.record ? <Facts r={s.record} /> : <p>{S.personName(s.officer)} has not sent an update.</p>}
    <div className="row">{S.may(me, 'plan') && (!s.record || s.returned) && <button className="btn" onClick={() => run(S.remind(me, s.id), `Reminder sent to ${S.personName(s.officer)}.`)}>Remind {S.personName(s.officer)}</button>}{S.may(me, 'review') && s.record && <a className="btn" href={url('review', s.id)}>Open in review</a>}{S.rooms(me).includes(s.id) && <a className="btn soft" href={url('talk', s.id)}>Talk about it</a>}</div>
    {S.may(me, 'plan') && !s.record && <Field label="Community mobilizer"><select value={s.officer} onChange={(e) => run(S.reassign(me, s.id, e.target.value), 'Moved. Both mobilizers have an alert.')}>{!officers.some((o) => o.id === s.officer) && <option value={s.officer}>{S.personName(s.officer)}, no access</option>}{officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>}
    <h3>What happened so far</h3><Story s={s} /></aside>
}

function PlanForm({ me, close }: { me: S.Person; close: () => void }) {
  const officers = S.db.people.filter((p) => p.role === 'officer' && p.active), [v, set] = useState({ indicator: '1.1', woreda: 'Dubti', site: '1', officer: officers[0]?.id ?? '', day: S.dayValue(S.now()), due: S.dayValue(S.addDays(S.now(), 2)) }), [bad, say] = useState(''), up = (o: Partial<typeof v>) => { set({ ...v, ...o }); say('') }
  const send = (e: React.FormEvent) => { e.preventDefault(); const no = S.plan(me, { ...v, site: Number(v.site), day: S.fromDay(v.day), due: S.fromDay(v.due) }); if (no) return say(no); close(); run(null, `Planned. ${S.personName(v.officer)} has an alert.`) }
  return <Dialog title="Plan a session" close={close}><form className="form" onSubmit={send}><Field label="Kind of session"><select value={v.indicator} onChange={(e) => up({ indicator: e.target.value })}>{S.INDICATORS.map((i) => <option key={i.id} value={i.id}>{i.session}</option>)}</select></Field>
    <div className="pair"><Field label="Woreda"><select value={v.woreda} onChange={(e) => { const o = S.db.sessions.find((s) => s.woreda === e.target.value && officers.some((p) => p.id === s.officer)); up({ woreda: e.target.value, officer: o?.officer ?? v.officer }) }}>{S.WOREDAS.map((w) => <option key={w}>{w}</option>)}</select></Field><Field label="Site number"><input inputMode="numeric" value={v.site} onChange={(e) => up({ site: e.target.value })} /></Field></div>
    <Field label="Community mobilizer"><select value={v.officer} onChange={(e) => up({ officer: e.target.value })}>{officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
    <div className="pair"><Field label="Day of the session"><input type="date" value={v.day} onChange={(e) => up({ day: e.target.value })} /></Field><Field label="Update due"><input type="date" value={v.due} onChange={(e) => up({ due: e.target.value })} /></Field></div><Bad t={bad} /><button className="btn">Plan it</button></form></Dialog>
}

// ---- the field officer: my sessions, and one short form
export function Mine({ me, id }: { me: S.Person; id: string }) {
  const s = S.find(id); if (s?.officer === me.id) return <Record key={s.id + S.statusOf(s)} me={me} s={s} />
  const l = S.db.sessions.filter((x) => x.officer === me.id).sort((a, b) => (a.due < b.due ? -1 : 1)), q = S.db.phone, st = (x: S.Session) => S.statusOf(x), need = l.filter((x) => ['missing', 'returned'].includes(st(x)) && !q[x.id]), n = need.length, held = l.filter((x) => q[x.id])
  const Part = ({ t, list }: { t: string; list: S.Session[] }) => list.length ? <section><h2 className="sub">{tr(t)}</h2><div className="panel">{list.map((x) => <a className="srow" key={x.id} href={url('my', x.id)}><Num s={x} /><span className="who"><b>{tr(S.titleOf(x))}</b><span>{trPlace(x)}</span></span><span className={'fact tint-' + st(x)}>{q[x.id] ? tr('On this phone') : st(x) === 'missing' ? tr('Update overdue since {0}', trDay(x.due)) : st(x) === 'returned' ? tr('The reviewer has a question') : st(x) === 'planned' ? tr('Planned for {0}', trDay(x.day)) : x.record!.held ? tr('{0} people', x.record!.total) : tr('It did not take place')}</span><Icon n="next" /></a>)}</div></section> : null
  return <div className="officer"><Band t={n === 0 ? tr('Nothing is waiting for you') : n === 1 ? tr('1 session needs you') : tr('{0} sessions need you', n)} lede={tr('Hello, {0}', me.name)} />
    <Part t="On this phone" list={held} /><Part t="Needs you" list={need} /><Part t="Coming up" list={l.filter((x) => st(x) === 'planned' && !q[x.id])} /><Part t="With the office" list={l.filter((x) => st(x) === 'review')} /><Part t="Approved" list={l.filter((x) => st(x) === 'approved').reverse()} /></div>
}
function Record({ me, s }: { me: S.Person; s: S.Session }) {
  const old = S.db.phone[s.id]?.record ?? s.record, st = S.statusOf(s), can = st !== 'review' && st !== 'approved', [f, set] = useState({ held: old?.held ?? true, day: S.dayValue(old?.date ?? (S.when(s.day) > S.now() ? S.now() : s.day)), total: old?.held ? String(old.total) : '', women: old?.women != null ? String(old.women) : '', note: old?.note ?? '', answer: S.db.phone[s.id]?.answer ?? '' }), [bad, say] = useState('')
  const up = (o: Partial<typeof f>) => { set({ ...f, ...o }); say('') }, whole = (v: string) => (/^\d{1,5}$/.test(v.trim()) ? Number(v) : NaN), total = whole(f.total) || 0, women = f.women.trim() ? whole(f.women) : null
  const send = (e: React.FormEvent) => { e.preventDefault(); const on = navigator.onLine, no = S.save(me, s.id, { held: f.held, date: S.iso(S.fromDay(f.day)), total: f.held ? whole(f.total) : 0, women: f.held ? women : null, note: f.note.trim(), savedAt: S.iso(S.now()) }, f.answer, on); if (no) return say(tr(no)); run(null, on ? tr('Sent to the office') : tr('Saved on this phone')); go('my') }
  const q = [...s.story].reverse().find((l) => l.kind === 'question')
  return <div className="officer one"><a className="backlink" href={url('my')}><Icon n="back" />{tr('Back')}</a><div className="shead"><Num s={s} size={62} /><div><h1>{tr(S.titleOf(s))}</h1><p className="lede">{trPlace(s)}</p></div></div>
    {can ? <form className="panel pad record" onSubmit={send}><div className="form">{s.returned && q && <blockquote><b>{tr('The reviewer has a question')}</b><p>{q.text}</p></blockquote>}
        <Field label={tr('Did the session take place?')}><Pick items={['yes', 'no'] as const} value={f.held ? 'yes' : 'no'} set={(v) => up({ held: v === 'yes' })} label={tr('Did the session take place?')} text={(v) => tr(v === 'yes' ? 'Yes' : 'No')} /></Field>
        <Field label={tr('Which day?')}><input type="date" value={f.day} max={S.dayValue(S.now())} onChange={(e) => up({ day: e.target.value })} /></Field>
        {f.held && <div className="pair"><Field label={tr('Total attendance')}><input className="bignum" inputMode="numeric" maxLength={5} value={f.total} onChange={(e) => up({ total: e.target.value })} /></Field><Field label={tr('Of these, women and girls')} hint={tr('Leave empty if you did not count')}><input className="bignum" inputMode="numeric" maxLength={5} value={f.women} onChange={(e) => up({ women: e.target.value })} /></Field></div>}
        {f.held && total > 0 && women != null && women >= 0 && women <= total && <Share n={total} w={women} />}
        <Field label={tr(f.held ? 'Note for the reviewer' : 'Why not?')}><textarea rows={2} maxLength={300} value={f.note} placeholder={f.held ? tr('Optional') : ''} onChange={(e) => up({ note: e.target.value })} /></Field>
        {s.returned && <Field label={tr('Your answer to the reviewer')}><textarea rows={2} maxLength={300} value={f.answer} onChange={(e) => up({ answer: e.target.value })} /></Field>}<Bad t={bad} /><button className="btn">{tr('Send for review')}</button><p className="fine">{tr('Only totals leave this phone. Never write names, and never describe a case. Photos and location are off.')}</p></div></form>
      : <div className="panel pad record"><div><State st={st} /><p className="figure"><b>{s.record!.held ? s.record!.total : ''}</b><span>{s.record!.held ? tr('{0} people', '').trim() : tr('It did not take place')}{s.record!.women != null && `. ${tr('Of these, {0} women and girls', s.record!.women)}`}</span></p></div></div>}
    <a className="btn soft" href={url('talk', s.id)}>{tr('Talk')}</a><h2 className="sub">{tr('What happened so far')}</h2><Story s={s} /></div>
}
