// Accounts, sign in rules and incidents. The same habit: a rule answers with the reason when it says no.
import * as S from './store'
import * as G from './guard'
import { REGIONAL, regionOf, openOf } from './work'
export interface Ask { id: string; kind: 'invite' | 'role'; person: string; name: string; from: S.Role | null; role: S.Role; area: string; until: string; by: string; at: string; answer: '' | 'yes' | 'no'; doneBy: string; doneAt: string }
export interface Incident { id: string; what: string; level: Level; by: string; at: string; toldAt: string | null; closedAt: string | null; lesson: string }
export type Two = 'off' | 'leaders' | 'all'
export type Level = 'No personal data' | 'Personal data' | 'Not known yet'
export interface Org { two: Two; idle: number; asks: Ask[]; until: Record<string, string>; area: Record<string, string>; came: Record<string, string>; tries: Record<string, { n: number; at: string }>; incidents: Incident[]; seals: string[]; seals2: string[]; first: number; n: number }
export const seedOrg = (): Org => ({ two: 'leaders', idle: 60, asks: [], until: {}, area: {}, came: {}, tries: {}, incidents: [], seals: [], seals2: [], first: 0, n: 0 })
const change: typeof S.change = (rule) => S.change(rule), t = () => S.iso(S.now()), o = () => S.desk.org

/** Work that can change numbers, money or access. A second person has to agree before somebody gets it. */
export const WEIGHTY: S.Role[] = ['reviewer', 'finance', 'director', 'admin', 'exec', 'merl', 'finlead']
export const LEADERS: S.Role[] = ['exec', 'director', 'admin', 'finance', 'finlead']
export const TWO: [Two, string][] = [['off', 'Nobody'], ['leaders', 'Directors, finance and IT'], ['all', 'Everybody']]
export const IDLE = [15, 30, 60]
export const TRIES = 5, REST = 5, HOURS = 72
export const over = (id: string) => { const u = o().until[id]; return !!u && S.daysBetween(S.when(u), S.now()) > 0 }

// ---- signing in with two steps
export const needsCode = (p: S.Person) => o().two === 'all' || (o().two === 'leaders' && LEADERS.includes(p.role))
export const secretOf = (id: string) => 'alignAfrica demo ' + id
export const resting = (id: string) => { const x = o().tries[id]; return !!x && x.n >= TRIES && S.now().getTime() - S.when(x.at).getTime() < REST * 6e4 }
export function enter(id: string, typed = ''): string | null {
  const p = S.everyone().find((x) => x.id === id)
  if (p && p.active && !over(id) && needsCode(p)) {
    if (resting(id)) return 'Too many wrong codes. Wait five minutes and try again.'
    if (!G.codeFits(secretOf(id), S.now().getTime(), typed)) { change(() => { const x = o().tries[id]; o().tries[id] = { n: (x && x.n < TRIES ? x.n : 0) + 1, at: t() }; S.log(p, 'Wrong code at sign in', '') }); return 'This code is not right. Look at the phone again.' }
  }
  const no = S.enter(id); if (!no) change(() => { delete o().tries[id]; o().came[id] ??= t() }); return no
}
export const setRule = (by: S.Person, two: Two, idle: number) => change(() => {
  if (!S.may(by, 'people')) return 'Only the IT administrator can change the sign in rules.'
  if (!TWO.some(([x]) => x === two) || !IDLE.includes(idle)) return 'Choose one of the rules.'
  if (two !== o().two) S.log(by, `Changed the two step rule: ${TWO.find(([x]) => x === two)![1]}`, '')
  if (idle !== o().idle) S.log(by, `Changed the automatic sign out to ${idle} minutes`, '')
  o().two = two; o().idle = idle
})

// ---- giving, changing and ending access
const tidy = (n: string) => n.trim().replace(/\s+/g, ' ')
const endOk = (d: string) => !d || S.daysBetween(S.now(), S.fromDay(d)) > 0
const badArea = (role: S.Role, area: string) => role === 'officer' && !S.WOREDAS.includes(area) ? 'Choose the woreda.' : REGIONAL.includes(role) && !regionOf(area) ? 'Choose the region.' : null
/** Only these jobs have a place. Everybody else works for the whole organisation. */
export const hasArea = (role: S.Role) => role === 'officer' || REGIONAL.includes(role)
const place = (a: Ask) => {
  if (a.kind === 'invite') { (S.PHONE_ROLES.includes(a.role) ? S.db.people : S.desk.staff).push({ id: a.person, name: a.name, role: a.role, active: true }) } else S.everyone().find((p) => p.id === a.person)!.role = a.role
  if (a.area) { o().area[a.person] = a.area; const p = S.desk.staff.find((x) => x.id === a.person); if (p) { p.region = a.area; p.district = ''; delete p.boss } }
  if (a.until) o().until[a.person] = a.until
}
export const invite = (by: S.Person, name: string, role: S.Role, area = '', until = '') => change(() => {
  const n = tidy(name)
  if (!S.may(by, 'people')) return 'Only the IT administrator can invite people.'
  if (n.length < 3) return 'Write the name of the person.'
  if (S.hasContact(n)) return S.NO_CONTACT
  if (!S.ROLE[role]) return 'Choose the work of this person.'
  if (S.everyone().some((p) => p.name.toLowerCase() === n.toLowerCase()) || o().asks.some((a) => !a.answer && a.name.toLowerCase() === n.toLowerCase())) return 'There is already a person with this name.'
  if (badArea(role, area)) return badArea(role, area)
  if (!endOk(until)) return 'The last day must be after today.'
  const a: Ask = { id: 'R-' + ++o().n, kind: 'invite', person: 'new' + o().n, name: n.slice(0, 60), from: null, role, area: hasArea(role) ? area : '', until: until ? S.iso(S.fromDay(until)) : '', by: by.id, at: t(), answer: '', doneBy: '', doneAt: '' }
  if (WEIGHTY.includes(role)) { o().asks.push(a); S.notifyRole('director', 'Access to decide', `${a.name}, ${S.ROLE[role]}`, ''); S.log(by, `Asked for access: ${a.name}, ${S.ROLE[role]}`, ''); return }
  place(a); S.log(by, `Invited ${a.name}, ${S.ROLE[role]}`, '')
})
const blocked = (p: S.Person, role: S.Role) => {
  if (p.role === role) return 'This is already the work of this person.'
  if (S.PHONE_ROLES.includes(p.role) !== S.PHONE_ROLES.includes(role)) return 'This work needs its own account. Invite the person for it instead.'
  if (openOf(p.id).length) return 'This person still has open tasks. Finish them or give them to somebody else first.'
  if (p.role === 'officer' && S.db.sessions.some((s) => s.officer === p.id && !s.approvedAt)) return 'This person still has open sessions. Finish them or give them to somebody else first.'
  if (['admin', 'director', 'reviewer', 'coordinator', 'exec', 'area'].includes(p.role) && S.everyone().filter((x) => x.active && x.role === p.role).length < 2) return 'Nobody else does this work. Invite a second person first.'
  return null
}
export const changeWork = (by: S.Person, id: string, role: S.Role, area = '') => change(() => {
  const p = S.everyone().find((x) => x.id === id)
  if (!S.may(by, 'people') || !p) return 'Only the IT administrator can change the work of a person.'
  if (id === by.id) return 'You cannot change your own access.'
  const no = blocked(p, role); if (no) return no
  if (badArea(role, area)) return badArea(role, area)
  if (o().asks.some((a) => !a.answer && a.person === id)) return 'The director still has to decide about this person.'
  o().asks.push({ id: 'R-' + ++o().n, kind: 'role', person: id, name: p.name, from: p.role, role, area: hasArea(role) ? area : '', until: '', by: by.id, at: t(), answer: '', doneBy: '', doneAt: '' })
  S.notifyRole('director', 'Access to decide', `${p.name}, ${S.ROLE[role]}`, ''); S.log(by, `Asked to change the work of ${p.name} to ${S.ROLE[role]}`, '')
})
export const setEnd = (by: S.Person, id: string, d: string) => change(() => {
  if (!S.may(by, 'people')) return 'Only the IT administrator can change access.'
  if (id === by.id) return 'You cannot change your own access.'
  if (!endOk(d)) return 'The last day must be after today.'
  if ((o().until[id] ?? '').slice(0, 10) === d) return
  if (d) o().until[id] = S.iso(S.fromDay(d)); else delete o().until[id]
  S.log(by, d ? `Access of ${S.personName(id)} ends on ${S.long(S.fromDay(d))}` : `Access of ${S.personName(id)} has no last day`, '')
})
export const openAsks = () => o().asks.filter((a) => !a.answer)
export const decideAsk = (by: S.Person, id: string, yes: boolean) => change(() => {
  const a = o().asks.find((x) => x.id === id)
  if (!S.may(by, 'grant')) return 'Only the programme director or the executive director can decide about access.'
  if (!a || a.answer) return 'This is already decided.'
  if (a.by === by.id || a.person === by.id) return 'Nobody decides about their own access.'
  if (yes && a.kind === 'role') { const p = S.everyone().find((x) => x.id === a.person), no = p ? blocked(p, a.role) : 'This person is not here any more.'; if (no) return no }
  a.answer = yes ? 'yes' : 'no'; a.doneBy = by.id; a.doneAt = t(); if (yes) place(a)
  S.notify(a.by, yes ? 'Access agreed' : 'Access refused', `${a.name}, ${S.ROLE[a.role]}`, ''); S.log(by, `${yes ? 'Agreed' : 'Refused'} access: ${a.name}, ${S.ROLE[a.role]}`, '')
})

// ---- the activity list, sealed line by line
export function sealLog() {
  const add = (l: unknown[], s: string[]) => { for (let i = s.length; i < l.length; i++) s.push(G.seal(s[i - 1] ?? '', l[i])) }
  // The phone can bring the sample data back by itself. Then the list starts again, and so do the seals.
  if (S.db.log.length < o().seals.length && S.db.log.length <= o().first) o().seals = []
  if (!o().seals.length) o().first = S.db.log.length
  add(S.db.log, o().seals); add(S.desk.log, o().seals2)
}
export function checkLog(lines: S.LogLine[] = S.db.log) { const a = G.firstBroken(lines, o().seals), b = G.firstBroken(S.desk.log, o().seals2); return { ok: a < 0 && b < 0, lines: o().seals.length + o().seals2.length, at: a >= 0 ? a : b, last: (o().seals.at(-1) ?? '').slice(0, 16) } }

// ---- when something goes wrong
export const LEVELS: Level[] = ['Personal data', 'Not known yet', 'No personal data']
export const deadline = (i: Incident) => new Date(S.when(i.at).getTime() + HOURS * 36e5)
export const hoursLeft = (i: Incident) => Math.floor((deadline(i).getTime() - S.now().getTime()) / 36e5)
export const mustTell = (i: Incident) => i.level !== 'No personal data' && !i.toldAt && !i.closedAt
export const addIncident = (by: S.Person, what: string, level: Level) => change(() => {
  if (!S.may(by, 'people')) return 'Only the IT administrator can open an incident.'
  if (what.trim().length < 10) return 'Write what happened, in one or two sentences.'
  if (S.hasContact(what)) return S.NO_CONTACT
  if (!LEVELS.includes(level)) return 'Choose what is touched.'
  o().incidents.push({ id: 'I-' + ++o().n, what: what.trim().slice(0, 300), level, by: by.id, at: t(), toldAt: null, closedAt: null, lesson: '' })
  S.notifyRole('director', 'Security incident', what.trim().slice(0, 90), ''); S.log(by, 'Opened a security incident', '')
})
export const incidentStep = (by: S.Person, id: string, step: 'told' | 'close' | 'none', lesson = '') => change(() => {
  const i = o().incidents.find((x) => x.id === id)
  if (!S.may(by, 'people') || !i || i.closedAt) return 'Only the IT administrator can change an open incident.'
  if (step === 'none') { i.level = 'No personal data'; S.log(by, `Checked incident ${id}: no personal data`, ''); return }
  if (step === 'told') { i.toldAt = t(); S.log(by, `Incident ${id}: the authority was told`, ''); return }
  if (mustTell(i)) return i.level === 'Not known yet' ? 'First find out if personal data is touched.' : 'First tell the authority.'
  if (lesson.trim().length < 10) return 'Write what changes, so that it does not happen again.'
  if (S.hasContact(lesson)) return S.NO_CONTACT
  i.closedAt = t(); i.lesson = lesson.trim().slice(0, 300); S.log(by, `Closed incident ${id}`, '')
})
