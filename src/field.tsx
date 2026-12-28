import { useEffect, useRef, useState } from 'react'
import * as S from './store'
import * as T from './tools'
import { FieldMap } from './ground'
import { PlanPage } from './roles'
import { PlaceNote } from './community'
import { GetReady } from './desks'
import { Num, State, WORD, Story, Top, Info, Pick, Dialog, Field, Bad, Icon, go, run, url, tr, many, day, longDay, trPlace, useNew, Rest } from './ui'

const ORDER: S.Status[] = ['planned', 'missing', 'returned', 'review', 'approved']
const late = (n: number) => many('1 day late', '{0} days late', n)
export function gaps() {
  const c = S.countOf, p = [c('review') && many('1 is being checked', '{0} are being checked', c('review')), c('returned') && many('1 has an open question', '{0} have an open question', c('returned')), c('missing') && many('1 has no numbers yet', '{0} have no numbers yet', c('missing')), c('planned') && many('1 is still to come', '{0} are still to come', c('planned'))].filter(Boolean) as string[]
  return p.length ? p.join(', ') + '.' : tr('Nothing holds the report back.')
}
function fact(s: S.Session) {
  const st = S.statusOf(s), n = s.receivedAt ? S.daysBetween(S.when(s.receivedAt), S.now()) : 0
  return st === 'missing' ? late(S.daysBetween(S.when(s.due), S.now())) : st === 'planned' ? tr('Planned for {0}', day(s.day)) : st === 'returned' ? tr('Waiting for {0}', S.personName(s.officer)) : st === 'review' ? (n ? many('Waits 1 day', 'Waits {0} days', n) : tr('Arrived today')) : s.record!.held ? tr('{0} people', s.record!.total) : tr('Not held')
}
const Row = ({ s, page, on }: { s: S.Session; page: string; on: boolean }) => <a className="srow" href={url(page, s.id)} aria-current={on ? 'true' : undefined}><Num s={s} /><span className="who"><b>{tr(S.titleOf(s))}</b><span>{trPlace(s)}, {S.personName(s.officer)}</span></span><State st={S.statusOf(s)} /><span className="fact">{fact(s)}</span><Icon n="next" /></a>

// ---- all sessions: where each one stands, on a board or on the map, and the list with search
export const Overview = ({ me, id }: { me: S.Person; id: string }) => <All me={me} id={id} page="field" />
export const Sessions = ({ me, id }: { me: S.Person; id: string }) => <All me={me} id={id} page="sessions" />
function All({ me, id, page }: { me: S.Person; id: string; page: string }) {
  const [only, set] = useState<S.Status | ''>(''), [find, look] = useState(''), [planning, plan] = useState(false), [view, see] = useState<'board' | 'map'>('board'), q = find.trim().toLowerCase(), open = S.find(id), all = S.db.sessions, rank = (s: S.Session) => ['missing', 'returned', 'review', 'planned', 'approved'].indexOf(S.statusOf(s))
  const l = all.filter((s) => (!only || S.statusOf(s) === only) && `${s.id} ${S.titleOf(s)} ${S.placeOf(s)} ${S.personName(s.officer)} ${tr(S.titleOf(s))} ${trPlace(s)}`.toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b) || (a.day < b.day ? 1 : -1))
  return <><Top t={tr('Sessions')} lede={<>{tr('{0} of {1} are ready for the partner.', S.countOf('approved'), all.length)} {gaps()}</>} how={['Every number is one session. It moves to the right when somebody has done their part.', 'Touch a number to see who has it, what is missing and what happened.', 'A dashed frame means: the numbers have not arrived.']}>{S.may(me, 'plan') && <button className="btn" onClick={() => plan(true)}><Icon n="plus" />{tr('Plan a session')}</button>}</Top>
    <Pick items={['board', 'map'] as const} value={view} set={see} label={tr('Show')} text={(v) => tr(v === 'board' ? 'By step' : 'On the map')} /><div className="view">{view === 'board' ? <Board on={id} page={page} /> : <FieldMap page={page} on={id} />}</div>
    <h2 className="sub">{tr('The list')}</h2><div className="filters"><div className="find"><Icon n="search" /><input type="search" value={find} onChange={(e) => look(e.target.value)} aria-label={tr('Find by place, person or number')} placeholder={tr('Find by place, person or number')} /></div><div className="chips" role="group" aria-label={tr('Show')}>{(['', ...ORDER] as const).filter((st) => !st || S.countOf(st) || st === only).map((st) => <button key={st} aria-pressed={only === st} onClick={() => set(st)}>{tr(st ? WORD[st] : 'All')} <b>{st ? S.countOf(st) : all.length}</b></button>)}</div></div>
    <div className="panel"><Rest n={6} on={id}>{l.length ? l.map((s) => <Row key={s.id} s={s} page={page} on={s.id === id} />) : <p className="none">{tr('No session fits. Clear the search or choose All.')}</p>}</Rest></div>
    {open && <Side s={open} me={me} page={page} />}{planning && <PlanForm me={me} close={() => plan(false)} />}</>
}
function Board({ on, page }: { on: string; page: string }) {
  const box = useRef<HTMLDivElement>(null), [W, setW] = useState(0), D = 52, G = 9
  useEffect(() => { const el = box.current!, r = new ResizeObserver(() => setW(el.clientWidth)); r.observe(el); return () => r.disconnect() }, [])
  const wide = W >= 640, spot = new Map<string, [number, number]>(), cols: { st: S.Status; n: number; x: number; y: number; w: number; h: number }[] = []; let x = 0, y = 0, most = 2
  ORDER.forEach((st) => { const mine = S.db.sessions.filter((s) => S.statusOf(s) === st), w = wide ? (W / 6.6) * (st === 'approved' ? 2.6 : 1) : W, per = Math.max(1, Math.floor((w - 32 + G) / (D + G))), rows = Math.ceil(mine.length / per)
    mine.forEach((s, i) => spot.set(s.id, [x + 16 + (i % per) * (D + G), y + (wide ? 66 : 48) + Math.floor(i / per) * (D + G)])); const h = rows ? 54 + rows * (D + G) : 48; cols.push({ st, n: mine.length, x, y, w, h }); if (wide) { x += w; most = Math.max(most, rows) } else y += h })
  const H = wide ? 66 + most * (D + G) + 10 : y
  return <div className={'board' + (wide ? ' across' : '')} ref={box} style={{ height: H }} role="group" aria-label={tr('Where every session is now')}>{W > 0 && <>{cols.map((c) => <div key={c.st} className={'col st-' + c.st} style={{ left: c.x, top: c.y, width: c.w, height: wide ? H : c.h }}><b>{c.n}</b> {tr(c.st === 'approved' && c.w > 260 ? 'Approved, counts in the report' : WORD[c.st])}</div>)}
    {S.db.sessions.map((s) => { const p = spot.get(s.id)!; return <a key={s.id} href={url(page, s.id)} className={s.id === on ? 'on' : ''} style={{ transform: `translate(${p[0]}px,${p[1]}px)` }} title={`${tr(S.titleOf(s))}, ${trPlace(s)}`} aria-label={`${S.num(s)}, ${tr(S.titleOf(s))}, ${trPlace(s)}, ${tr(WORD[S.statusOf(s)])}`}><Num s={s} size={D} /></a> })}</>}</div>
}

export function Plan({ me, id }: { me: S.Person; id: string }) { const [planning, plan] = useState(false); useNew(id, () => S.may(me, 'plan') && plan(true)); return <><PlanPage add={() => plan(true)} />{planning && <PlanForm me={me} close={() => plan(false)} />}</> }

export const Head = ({ s }: { s: S.Session }) => <div className="shead"><Num s={s} size={62} /><div><h2>{tr(S.titleOf(s))}</h2><p>{trPlace(s)}, {S.personName(s.officer)}</p><State st={S.statusOf(s)} /></div></div>
export const Facts = ({ r }: { r: S.Rec }) => <div className="facts">{r.held ? <><p className="figure"><b>{r.total}</b><span>{r.women != null ? tr('people, {0} women and girls', r.women) : tr('people, women and girls not counted')}</span></p>{r.women != null && r.total > 0 && <Share n={r.total} w={r.women} />}<p className="fine">{tr('Held on {0}', longDay(r.date))}</p></> : <p className="figure"><b>{tr('Not held')}</b></p>}{r.note && <blockquote>{r.note}</blockquote>}</div>
export const Share = ({ n, w }: { n: number; w: number }) => <div className="share" aria-hidden="true"><i style={{ width: `${Math.min(100, (w / Math.max(1, n)) * 100)}%` }} /></div>

function Side({ s, me, page }: { s: S.Session; me: S.Person; page: string }) {
  const st = S.statusOf(s), officers = S.db.people.filter((p) => p.role === 'officer' && p.active), close = () => go(page), ref = useRef<HTMLElement>(null), asked = S.desk.voices.filter((v) => v.session === s.id), paper = S.desk.recounts.find((r) => r.session === s.id), who = S.personName(s.officer)
  useEffect(() => { ref.current?.focus({ preventScroll: true }); const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [s.id])
  const next = { planned: tr('{0} holds the session and sends the numbers.', who), missing: tr('{0} must send the numbers. Remind or call.', who), returned: tr('{0} must answer the question.', who), review: tr('{0} must check the number.', S.db.people.find((p) => p.role === 'reviewer')!.name), approved: tr('Nothing. It counts in the report.') }[st]
  return <aside className="side" ref={ref} tabIndex={-1} aria-label={`${tr('Session')} ${S.num(s)}`}><button className="backlink" onClick={close}><Icon n="back" />{tr('Back to all sessions')}</button><Head s={s} />
    <p className="hint"><Icon n="next" /><span><b>{tr('What comes next')}</b> {next}</span></p>
    {s.record ? <Facts r={s.record} /> : <PlaceNote woreda={s.woreda} site={s.site} />}
    <div className="row">{S.may(me, 'plan') && (!s.record || s.returned) && <button className="btn" onClick={() => run(S.remind(me, s.id), tr('Reminder sent to {0}.', who))}>{tr('Remind {0}', who)}</button>}{S.may(me, 'review') && s.record && <a className="btn" href={url('review', s.id)}>{tr('Open the check')}</a>}{S.rooms(me).includes(s.id) && <a className="btn soft" href={url('talk', s.id)}>{tr('Talk about it')}</a>}</div>
    <Info rows={[[tr('Planned for'), longDay(s.day)], [tr('Numbers due'), day(s.due)], [tr('Arrived'), s.receivedAt ? day(s.receivedAt) : ''], [tr('Approved'), s.approvedAt ? day(s.approvedAt) : ''], [tr('Paper sheet'), paper ? tr('{0} on paper, {1} in the record', paper.found, paper.reported) : s.approvedAt ? tr('Not compared yet') : '']]} />
    {S.may(me, 'plan') && !s.record && <Field label={tr('Community mobilizer')}><select value={s.officer} onChange={(e) => run(S.reassign(me, s.id, e.target.value), 'Moved. Both mobilizers have an alert.')}>{!officers.some((o) => o.id === s.officer) && <option value={s.officer}>{tr('{0}, no access', who)}</option>}{officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>}
    {asked.length > 0 && <><h3>{tr('What people asked there')}</h3>{asked.map((v) => <blockquote key={v.id}>{v.text}{me.role === 'coordinator' && <a className="link" href={url('voices', v.id)}>{tr('Open the question')}</a>}</blockquote>)}</>}
    <h3>{tr('What happened so far')}</h3><Story s={s} /></aside>
}

function PlanForm({ me, close }: { me: S.Person; close: () => void }) {
  const officers = S.db.people.filter((p) => p.role === 'officer' && p.active), [v, set] = useState({ indicator: '1.1', woreda: 'Dubti', site: '1', officer: officers[0]?.id ?? '', day: S.dayValue(S.now()), due: S.dayValue(S.addDays(S.now(), 2)) }), [bad, say] = useState(''), up = (o: Partial<typeof v>) => { set({ ...v, ...o }); say('') }
  const send = (e: React.FormEvent) => { e.preventDefault(); const no = S.plan(me, { ...v, site: Number(v.site), day: S.fromDay(v.day), due: S.fromDay(v.due) }); if (no) return say(no); close(); run(null, tr('Planned. {0} has an alert.', S.personName(v.officer))) }
  return <Dialog title={tr('Plan a session')} close={close}><form className="form" onSubmit={send}><Field label={tr('Kind of session')}><select value={v.indicator} onChange={(e) => up({ indicator: e.target.value })}>{S.INDICATORS.map((i) => <option key={i.id} value={i.id}>{tr(i.session)}</option>)}</select></Field>
    <div className="pair"><Field label={tr('Woreda')}><select value={v.woreda} onChange={(e) => { const o = S.db.sessions.find((s) => s.woreda === e.target.value && officers.some((p) => p.id === s.officer)); up({ woreda: e.target.value, officer: o?.officer ?? v.officer }) }}>{S.WOREDAS.map((w) => <option key={w} value={w}>{tr(w)}</option>)}</select></Field><Field label={tr('Site number')}><input inputMode="numeric" value={v.site} onChange={(e) => up({ site: e.target.value })} /></Field></div>
    <Field label={tr('Community mobilizer')}><select value={v.officer} onChange={(e) => up({ officer: e.target.value })}>{officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
    <div className="pair"><Field label={tr('Day of the session')}><input type="date" value={v.day} onChange={(e) => up({ day: e.target.value })} /></Field><Field label={tr('Numbers due')}><input type="date" value={v.due} onChange={(e) => up({ due: e.target.value })} /></Field></div><PlaceNote woreda={v.woreda} site={Number(v.site)} /><Bad t={bad} /><button className="btn">{tr('Plan it')}</button></form></Dialog>
}

// ---- the field officer: my sessions, and one short form
export function Mine({ me, id }: { me: S.Person; id: string }) {
  const s = S.find(id); if (s?.officer === me.id) return <Record key={s.id + S.statusOf(s)} me={me} s={s} />
  const l = S.db.sessions.filter((x) => x.officer === me.id).sort((a, b) => (a.due < b.due ? -1 : 1)), q = S.db.phone, st = (x: S.Session) => S.statusOf(x), need = l.filter((x) => ['missing', 'returned'].includes(st(x)) && !q[x.id]), n = need.length, held = l.filter((x) => q[x.id])
  const Part = ({ t, list }: { t: string; list: S.Session[] }) => list.length ? <section><h2 className="sub">{tr(t)}</h2><div className="panel"><Rest>{list.map((x) => <a className="srow" key={x.id} href={url('my', x.id)}><Num s={x} /><span className="who"><b>{tr(S.titleOf(x))}</b><span>{trPlace(x)}</span></span><span className={'fact tint-' + st(x)}>{q[x.id] ? tr('On this phone') : st(x) === 'missing' ? tr('Update overdue since {0}', day(x.due)) : st(x) === 'returned' ? tr('The reviewer has a question') : st(x) === 'planned' ? tr('Planned for {0}', day(x.day)) : x.record!.held ? tr('{0} people', x.record!.total) : tr('It did not take place')}</span><Icon n="next" /></a>)}</Rest></div></section> : null
  return <div className="officer"><Top t={tr('My sessions')} lede={n === 0 ? tr('Nothing is waiting for you') : many('1 session needs you', '{0} sessions need you', n)} how={['Hold the session and count the people. The page Count people helps you.', 'Open the session here and write the numbers. It also works without signal.', 'When the MERL officer asks a question, it comes back here.']}><a className="btn" href={url('count')}><Icon n="count" />{tr('Count people')}</a></Top>
    {Part({ t: 'On this phone', list: held })}{Part({ t: 'Needs you', list: need })}{Part({ t: 'Coming up', list: l.filter((x) => st(x) === 'planned' && !q[x.id]) })}{Part({ t: 'With the office', list: l.filter((x) => st(x) === 'review') })}{Part({ t: 'Approved', list: l.filter((x) => st(x) === 'approved').reverse() })}</div>
}
function Record({ me, s }: { me: S.Person; s: S.Session }) {
  const old = S.db.phone[s.id]?.record ?? s.record, mineT = T.tallyOf(me), touch = !old && mineT.session === s.id && T.tallySum(mineT) ? mineT : null, bring = S.desk.voices.filter((v) => v.by === me.id && T.voiceState(v) === 'tell'), st = S.statusOf(s), can = st !== 'review' && st !== 'approved', [f, set] = useState({ held: old?.held ?? true, day: S.dayValue(old?.date ?? (S.when(s.day) > S.now() ? S.now() : s.day)), total: old?.held ? String(old.total) : touch ? String(T.tallySum(touch)) : '', women: old?.women != null ? String(old.women) : touch ? String(touch.women + touch.girls) : '', note: old?.note ?? '', answer: S.db.phone[s.id]?.answer ?? '' }), [bad, say] = useState('')
  const up = (o: Partial<typeof f>) => { set({ ...f, ...o }); say('') }, whole = (v: string) => (/^\d{1,5}$/.test(v.trim()) ? Number(v) : NaN), total = whole(f.total) || 0, women = f.women.trim() ? whole(f.women) : null
  const send = (e: React.FormEvent) => { e.preventDefault(); const on = navigator.onLine, no = S.save(me, s.id, { held: f.held, date: S.iso(S.fromDay(f.day)), total: f.held ? whole(f.total) : 0, women: f.held ? women : null, note: f.note.trim(), savedAt: S.iso(S.now()) }, f.answer, on); if (no) return say(no); if (touch) T.clearTally(me); run(null, on ? 'Sent to the office' : 'Saved on this phone'); go('my') }
  const q = [...s.story].reverse().find((l) => l.kind === 'question')
  return <div className="officer one"><a className="backlink" href={url('my')}><Icon n="back" />{tr('Back')}</a><div className="shead"><Num s={s} size={62} /><div><h1>{tr(S.titleOf(s))}</h1><p className="lede">{trPlace(s)}, {day(s.day)}</p></div></div>{!s.record && <PlaceNote woreda={s.woreda} site={s.site} />}{st === 'planned' && <div className="panel pad"><GetReady me={me} k={s.id}>{bring.length > 0 && <p className="hint"><Icon n="voices" /><span>{tr('Bring this answer: {0}', bring[0].answer)}</span></p>}</GetReady></div>}
    {can ? <form className="panel pad record" onSubmit={send}><div className="form"><h2>{tr(s.returned ? 'Correct and answer' : 'Write the numbers')}</h2>{touch && <p className="hint"><Icon n="count" />{tr('These numbers come from your count.')}</p>}{!old && !touch && <a className="link" href={url('count')}><Icon n="count" />{tr('Not counted yet? Count by touch.')}</a>}{s.returned && q && <blockquote><b>{tr('The reviewer has a question')}</b><p>{q.text}</p></blockquote>}
        <Field label={tr('Did the session take place?')}><Pick items={['yes', 'no'] as const} value={f.held ? 'yes' : 'no'} set={(v) => up({ held: v === 'yes' })} label={tr('Did the session take place?')} text={(v) => tr(v === 'yes' ? 'Yes' : 'No')} /></Field>
        <Field label={tr('Which day?')}><input type="date" value={f.day} max={S.dayValue(S.now())} onChange={(e) => up({ day: e.target.value })} /></Field>
        {f.held && <div className="pair"><Field label={tr('Total attendance')}><input className="bignum" inputMode="numeric" maxLength={5} value={f.total} onChange={(e) => up({ total: e.target.value })} /></Field><Field label={tr('Of these, women and girls')} hint={tr('Leave empty if you did not count')}><input className="bignum" inputMode="numeric" maxLength={5} value={f.women} onChange={(e) => up({ women: e.target.value })} /></Field></div>}
        {f.held && total > 0 && women != null && women >= 0 && women <= total && <Share n={total} w={women} />}
        <Field label={tr(f.held ? 'Note for the reviewer' : 'Why not?')}><textarea rows={2} maxLength={300} value={f.note} placeholder={f.held ? tr('Optional') : ''} onChange={(e) => up({ note: e.target.value })} /></Field>
        {s.returned && <Field label={tr('Your answer to the reviewer')}><textarea rows={2} maxLength={300} value={f.answer} onChange={(e) => up({ answer: e.target.value })} /></Field>}<Bad t={bad} /><button className="btn">{tr('Send for review')}</button><p className="fine">{tr('Only totals leave this phone. Never write names, and never describe a case. Photos and location are off.')}</p></div></form>
      : <div className="panel pad record"><div><State st={st} /><p className="figure"><b>{s.record!.held ? s.record!.total : ''}</b><span>{s.record!.held ? tr('{0} people', '').trim() : tr('It did not take place')}{s.record!.women != null && `. ${tr('Of these, {0} women and girls', s.record!.women)}`}</span></p></div></div>}
    <a className="btn soft" href={url('talk', s.id)}>{tr('Talk')}</a><h2 className="sub">{tr('What happened so far')}</h2><Story s={s} /></div>
}
