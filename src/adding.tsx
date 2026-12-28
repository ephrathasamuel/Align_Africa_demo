// Everything a person can write down that is new, in one place: the list behind the button Add, and the forms the pages share.
import { useState, type ReactNode } from 'react'
import * as S from './store'
import * as T from './tools'
import * as W from './work'
import { Bad, Dialog, Field, day, run, tr } from './ui'

export const askAdd = () => dispatchEvent(new Event('addnew'))
const byLead = (me: S.Person) => W.teamOf(me).length > 0
interface Item { t: string; about: string; page: string; id: string }
/** Only what this person may really write. A page they do not have, or a right they do not have, is not offered. */
export function addable(me: S.Person, has: (page: string) => boolean): Item[] {
  if (me.role === 'board') return []
  const on = (ok: boolean, page: string, t: string, about: string, id = 'new'): Item[] => (ok && has(page) ? [{ t, about, page, id }] : []), a = W.scopeOf(me).region
  return [
    ...on(me.role === 'officer', 'my', 'Numbers of a session', 'Write how many people came', ''),
    ...on(true, 'tasks', byLead(me) ? 'Give a task' : 'Write my own task', byLead(me) ? 'To one person, with a day' : 'Something you want to do'),
    ...on(W.mayTell(me), 'tasks', 'Write down finished work', 'Work that nobody planned. Your lead checks it', 'did'),
    ...on(me.role === 'officer', 'voices', 'Write a question', 'What people asked in the community'),
    ...on(S.may(me, 'voice'), 'groups', 'Add a group', 'A new group you will visit'),
    ...on(S.may(me, 'plan'), 'plan', 'Plan a session', 'Place, day and mobilizer'),
    ...on(S.may(me, 'plan'), 'places', 'Add a place', 'A new site and its road'),
    ...on(T.canAgree(me), 'actions', 'Agree something', 'Who promised what, until when'),
    ...on(S.may(me, 'answer'), 'answers', 'Add an answer', 'So the next person finds it at once'),
    ...on(S.may(me, 'money'), 'costs', 'Write down a payment', 'For a session or for something else'),
    ...on(S.may(me, 'money'), 'money', 'Add a budget line', 'A new part of the budget'),
    ...on(S.may(me, 'partners'), 'partners', 'Add a partner', 'Who we report to, and when'),
    ...on(S.may(me, 'people'), 'people', 'Invite a person', 'Name, work and place'),
    ...on(!!a && W.mayShape(me, a) || me.role === 'exec', 'region', 'Add a kind of work', 'With its own steps'),
    ...on(!!a && W.mayShape(me, a) || me.role === 'exec', 'region', 'Add a district', 'A new part of the region', 'district'),
  ]
}

const num = (v: string) => (/^\d{1,9}$/.test(v.replace(/[\s,]/g, '')) ? Number(v.replace(/[\s,]/g, '')) : NaN), inDays = (n: number) => S.dayValue(S.addDays(S.now(), n))
function Form({ title, close, send, yes, btn = 'Save', children }: { title: string; close: () => void; send: () => string | null; yes: string; btn?: string; children: ReactNode }) {
  const [bad, say] = useState('')
  return <Dialog title={tr(title)} close={close}><form className="form" onSubmit={(e) => { e.preventDefault(); const no = send(); if (no) return say(no); close(); run(null, yes) }} onChange={() => say('')}>{children}<Bad t={bad} /><button className="btn">{tr(btn)}</button></form></Dialog>
}
const Text = ({ l, v, set, hint, max = 120, rows = 0 }: { l: string; v: string; set: (v: string) => void; hint?: string; max?: number; rows?: number }) => <Field label={tr(l)} hint={hint && tr(hint)}>{rows ? <textarea rows={rows} maxLength={max} value={v} onChange={(e) => set(e.target.value)} /> : <input value={v} maxLength={max} onChange={(e) => set(e.target.value)} />}</Field>
const Numb = ({ l, v, set, hint }: { l: string; v: string; set: (v: string) => void; hint?: string }) => <Field label={tr(l)} hint={hint && tr(hint)}><input inputMode="numeric" maxLength={12} value={v} onChange={(e) => set(e.target.value)} /></Field>
const Day = ({ l, v, set, min, max }: { l: string; v: string; set: (v: string) => void; min?: string; max?: string }) => <Field label={tr(l)}><input type="date" value={v} min={min} max={max} onChange={(e) => set(e.target.value)} /></Field>
const Tick = ({ l, v, set }: { l: string; v: boolean; set: (v: boolean) => void }) => <label className="tick"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} /><span>{tr(l)}</span></label>
type Is = { me: S.Person; close: () => void }

/** Work that is done already. It goes to the lead for a check, with or without a signal. */
export function Did({ me, close }: Is) {
  const a = W.scopeOf(me), r = W.regionOf(a.region), kinds = [...(r?.kinds ?? []), W.OTHER], [kind, pick] = useState('other'), [text, write] = useState(''), [on, date] = useState(inDays(0)), [n, people] = useState(''), [d, place] = useState(a.district), counts = W.kindOf(a.region, kind).counts
  return <Form title="Write down finished work" close={close} btn="Send for a check" yes={navigator.onLine ? 'Sent to your lead for a check.' : 'Kept on this device. It is sent when the signal returns.'} send={() => W.give(me, { text, kind, who: me.id, due: S.fromDay(on), did: { people: counts ? num(n) || null : null, district: d } })}>
    {r && <Field label={tr('Kind of work in {0}', r.id)}><select value={kind} onChange={(e) => { const k = e.target.value; pick(k); if (!text.trim() && k !== 'other') write(tr(W.kindOf(a.region, k).name)) }}>{kinds.map((k) => <option key={k.id} value={k.id}>{tr(k.name)}</option>)}</select></Field>}
    <Text l="What did you do?" v={text} set={write} max={160} hint="No names of participants, no phone numbers." />
    <div className="pair"><Day l="On which day?" v={on} set={date} min={inDays(-60)} max={inDays(0)} />{r && !a.district && <Field label={tr('District')}><select value={d} onChange={(e) => place(e.target.value)}><option value="">{tr('The whole region')}</option>{r.districts.map((x) => <option key={x} value={x}>{tr(x)}</option>)}</select></Field>}</div>
    {counts && <Numb l="How many people came?" v={n} set={people} hint="Only the total. Never names." />}</Form>
}
export function AddKind({ me, region, close }: Is & { region: string }) {
  const [name, set] = useState(''), [steps, list] = useState(''), [counts, count] = useState(true)
  return <Form title="Add a kind of work" close={close} yes="Added. You can choose it in a task now." send={() => W.addKind(me, region, name, counts, steps.split('\n'))}><p>{region}</p><Text l="Name" v={name} set={set} max={60} /><Text l="Steps, one on each line" v={steps} set={list} max={900} rows={4} /><Tick l="People come to it, so we count them" v={counts} set={count} /></Form>
}
export function AddDistrict({ me, region, close }: Is & { region: string }) {
  const [name, set] = useState('')
  return <Form title="Add a district" close={close} yes="Added." send={() => W.addDistrict(me, region, name)}><p>{region}</p><Text l="Name" v={name} set={set} max={40} /></Form>
}
export function AddGroup({ me, close }: Is) {
  const [name, set] = useState(''), [next, date] = useState('')
  return <Form title="Add a group" close={close} yes="Added." send={() => T.addGroup(me, name, next)}><Text l="Name of the group" v={name} set={set} max={60} hint="Write the group, never the people in it." /><Day l="Next meeting" v={next} set={date} min={inDays(1)} /></Form>
}
export function AddAnswer({ me, close }: Is) {
  const [topic, pick] = useState(''), [q, ask] = useState(''), [a, set] = useState('')
  return <Form title="Add an answer" close={close} yes="Added. Everybody who answers can use it." send={() => T.addAnswer(me, topic, q, a)}><Field label={tr('What is it about?')}><select value={topic} onChange={(e) => pick(e.target.value)}><option value="">{tr('Choose')}</option>{T.TOPICS.map((x) => <option key={x} value={x}>{tr(x)}</option>)}</select></Field><Text l="What do people ask?" v={q} set={ask} max={200} /><Text l="The answer, in simple words" v={a} set={set} max={500} rows={4} /></Form>
}
export function AddPay({ me, close }: Is) {
  const free = S.db.sessions.filter((s) => !S.desk.costs.some((c) => c.session === s.id)), [line, pick] = useState(''), [ses, choose] = useState(''), [what, write] = useState(''), [n, set] = useState(''), [paper, got] = useState(false), session = line === 'sessions'
  return <Form title="Write down a payment" close={close} yes="Saved. The budget is up to date." send={() => (session ? T.addCost(me, ses, num(n), paper) : T.addSpend(me, line, what, num(n), paper))}>
    <Field label={tr('Budget line')} hint={session && !free.length ? tr('Every session has a payment already.') : undefined}><select value={line} onChange={(e) => pick(e.target.value)}><option value="">{tr('Choose')}</option>{S.desk.budget.map((b) => <option key={b.id} value={b.id}>{tr(b.name)}</option>)}</select></Field>
    {session ? <Field label={tr('Session')}><select value={ses} onChange={(e) => choose(e.target.value)}><option value="">{tr('Choose')}</option>{free.map((s) => <option key={s.id} value={s.id}>{S.num(s)}, {tr(S.titleOf(s))}, {s.woreda}, {day(s.day)}</option>)}</select></Field> : <Text l="What was it for?" v={what} set={write} hint="For example fuel, airtime or printing." />}
    <Numb l="Amount in birr" v={n} set={set} /><Tick l="The receipts are here already" v={paper} set={got} /></Form>
}
export function AddLine({ me, close }: Is) {
  const [name, set] = useState(''), [n, plan] = useState('')
  return <Form title="Add a budget line" close={close} yes="Saved. The budget is up to date." send={() => T.addLine(me, name, num(n))}><Text l="Name" v={name} set={set} max={60} /><Numb l="Planned amount in birr" v={n} set={plan} /></Form>
}
const OFTEN = ['Every month', 'Every quarter', 'Every six months', 'Once, at the end']
export function AddPartner({ me, close }: Is) {
  const [v, set] = useState({ name: '', contact: '', agreement: '', ends: inDays(365), deadline: inDays(30), rhythm: OFTEN[1] }), up = (o: Partial<typeof v>) => set({ ...v, ...o })
  return <Form title="Add a partner" close={close} yes="Added." send={() => S.addPartner(me, { ...v, ends: S.fromDay(v.ends), deadline: S.fromDay(v.deadline) })}><Text l="Name" v={v.name} set={(name) => up({ name })} max={60} /><Text l="Responsible contact" v={v.contact} set={(contact) => up({ contact })} max={60} hint="Write the role, not a phone number" /><Text l="Agreement" v={v.agreement} set={(agreement) => up({ agreement })} max={60} />
    <Field label={tr('How often do we report?')}><select value={v.rhythm} onChange={(e) => up({ rhythm: e.target.value })}>{OFTEN.map((x) => <option key={x} value={x}>{tr(x)}</option>)}</select></Field><div className="pair"><Day l="First report due" v={v.deadline} set={(deadline) => up({ deadline })} min={inDays(0)} /><Day l="Agreement ends" v={v.ends} set={(ends) => up({ ends })} min={inDays(1)} /></div></Form>
}
