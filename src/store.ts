// The record and its rules. Same shape and same rules as lib/store.dart in the phone app,
// so the website and the phone read and write one record in this browser.
import { seedDesk, goodDesk, type Desk } from './desk'
import { seedOrg, sealLog, over } from './org'
import { seedWork, steppedIn, sendHeld, regionsOf } from './work'
export type Role = 'officer' | 'coordinator' | 'reviewer' | 'reporting' | 'director' | 'admin' | 'finance' | 'exec' | 'board' | 'manager' | 'merl' | 'finlead' | 'comms' | 'gesi' | 'hr' | 'logistics' | 'area' | 'project' | 'worker'
/** The phone app knows these jobs and no others. Everybody else is kept by the website only. */
export const PHONE_ROLES: Role[] = ['officer', 'coordinator', 'reviewer', 'reporting', 'director', 'admin']
export type Can = 'record' | 'plan' | 'review' | 'report' | 'signOff' | 'partners' | 'people' | 'seeLog' | 'pilot' | 'voice' | 'answer' | 'check' | 'money' | 'grant'
export type Status = 'planned' | 'missing' | 'returned' | 'review' | 'approved'
export interface Person { id: string; name: string; role: Role; active: boolean; boss?: string; region?: string; district?: string }
export interface Rec { held: boolean; date: string; total: number; women: number | null; note: string; savedAt: string }
export interface Line { by: string; kind: string; text: string; at: string }
export interface Session { id: string; indicator: string; woreda: string; site: number; officer: string; day: string; due: string; record: Rec | null; firstSaved: string | null; receivedAt: string | null; approvedAt: string | null; returned: boolean; story: Line[] }
export interface Partner { id: string; name: string; contact: string; agreement: string; ends: string; deadline: string; format: string; rhythm: string }
export interface ReportLine { indicator: string; planned: number; held: number; notHeld: number; people: number; women: number; noSplit: number }
export type ReportStatus = 'draft' | 'sent' | 'returned' | 'approved' | 'shared'
export interface Report { version: number; madeAt: string; madeBy: string; lines: ReportLine[]; left: Record<string, string>; summary: string; comment: string; status: ReportStatus; hours: number | null; approvedBy: string | null; sharedAt: string | null }
export interface Notice { to: string; title: string; text: string; ref: string; at: string; seen: boolean }
export interface LogLine { by: string; text: string; ref: string; at: string }
export interface OnPhone { officer: string; record: Rec; answer: string }
export interface Db {
  people: Person[]; sessions: Session[]; partners: Partner[]; reports: Report[]; notices: Notice[]; log: LogLine[]
  phone: Record<string, OnPhone>; baseline: Record<string, number>; target: Record<string, number>
  from: string; to: string; decision: string; decisionWhy: string; n: number
}
export interface Msg { room: string; by: string; text: string; at: string }
interface Talk { msgs: Msg[]; seen: Record<string, string> }

export const ROLE: Record<Role, string> = { officer: 'Community mobilizer', coordinator: 'Project coordinator', reviewer: 'MERL officer', finance: 'Finance officer', reporting: 'Reporting lead', director: 'Programme director', admin: 'IT administrator', exec: 'Executive director', board: 'Board member', manager: 'Programme manager', merl: 'MERL manager', finlead: 'Finance manager', comms: 'Communications and partnerships manager', gesi: 'Gender and inclusion specialist', hr: 'People and training officer', logistics: 'Logistics officer', area: 'Regional coordinator', project: 'Project officer', worker: 'Field worker' }
const RIGHTS: Record<Role, Can[]> = { officer: ['record', 'voice'], coordinator: ['plan', 'partners', 'answer'], reviewer: ['review', 'check'], finance: ['money'], reporting: ['report', 'partners'], director: ['signOff', 'pilot', 'seeLog', 'grant'], admin: ['people', 'seeLog'],
  exec: ['signOff', 'pilot', 'seeLog', 'grant', 'plan', 'partners', 'answer'], board: [], manager: ['answer'], merl: ['check'], finlead: ['money'], comms: ['partners'], gesi: ['answer'], hr: [], logistics: [], area: [], project: [], worker: [] }
/** What the executive director can do in the place of somebody else, for one hour and with a reason. Counting people is not in it: nobody counts a session they did not see. */
export const STAND_IN: Can[] = ['review', 'check', 'money', 'report', 'people']
export const WOREDAS = ['Dubti', 'Asayita', 'Afambo']
export const INDICATORS = [
  { id: '1.1', session: 'Community dialogue', text: 'People attending community dialogue sessions' },
  { id: '1.2', session: 'School club session', text: 'People attending school club sessions' },
  { id: '2.1', session: 'Local leaders meeting', text: 'People attending local leaders meetings' },
]
export const STATUS: Record<Status, string> = { planned: 'Planned', missing: 'No update', returned: 'Question sent back', review: 'Waiting for review', approved: 'Approved' }
export const REPORT: Record<ReportStatus, string> = { draft: 'Draft', sent: 'Waiting for the director', returned: 'Sent back by the director', approved: 'Approved to share', shared: 'Shared with the partner' }
/** Groups smaller than this are never printed, because a small number can point to a person. */
export const SMALL = 5

// ---- dates, written the way the phone writes them: local time, no zone
let clock = () => new Date()
export const now = () => clock()
export const iso = (d: Date) => { const p = (n: number, w = 2) => String(n).padStart(w, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}` }
export const when = (s: string) => new Date(s.slice(0, 23))
export const addDays = (d: Date, n: number, h = 0, m = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h, m)
export const daysBetween = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5)
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const short = (s: string | Date) => { const d = typeof s === 'string' ? when(s) : s; return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` }
export const long = (s: string | Date) => { const d = typeof s === 'string' ? when(s) : s; return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` }
export const stamp = (s: string) => { const d = when(s); return `${short(d)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
export const dayValue = (s: string | Date) => iso(typeof s === 'string' ? when(s) : s).slice(0, 10)
export const fromDay = (v: string) => new Date(v + 'T00:00:00')
const ET = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን']
export function ethiopian(d: Date): [number, number, number] {
  const j = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 2440588, a = j - 1723856, r = a % 1461, n = (r % 365) + 365 * Math.floor(r / 1460)
  return [4 * Math.floor(a / 1461) + Math.floor(r / 365) - Math.floor(r / 1460), Math.floor(n / 30) + 1, (n % 30) + 1]
}
export const etDate = (s: string) => { const [, m, d] = ethiopian(when(s)); return `${ET[m - 1]} ${d}` }

// ---- sample data. It follows the example in the proposal: 12 planned, 9 approved, 2 in review, 1 without an update.
export function seed(): Db {
  const today = addDays(now(), 0), at = (n: number, h: number, m = 0) => iso(addDays(today, n, h, m))
  const P = (id: string, name: string, role: Role): Person => ({ id, name, role, active: true })
  const people = [P('hawa', 'Hawa M.', 'officer'), P('ali', 'Ali D.', 'officer'), P('kedija', 'Kedija A.', 'officer'), P('mahlet', 'Mahlet T.', 'coordinator'), P('dawit', 'Dawit K.', 'reviewer'), P('sara', 'Sara G.', 'reporting'), P('tesfaye', 'Tesfaye B.', 'director'), P('nahom', 'Nahom W.', 'admin')]
  const partners: Partner[] = [
    { id: 'a', name: 'Lead partner', contact: 'Grants officer', agreement: 'Sample agreement 01', ends: at(700, 0), deadline: at(9, 0), format: 'Indicator table and short summary', rhythm: 'Every quarter' },
    { id: 'b', name: 'Partner B', contact: 'Programme manager', agreement: 'Sample agreement 02', ends: at(310, 0), deadline: at(36, 0), format: 'Not set up, outside the pilot', rhythm: 'Every six months' },
    { id: 'c', name: 'Partner C', contact: 'Regional office', agreement: 'Sample agreement 03', ends: at(58, 0), deadline: at(51, 0), format: 'Not set up, outside the pilot', rhythm: 'Once, at the end' },
  ]
  // indicator, woreda, site, day, saved after, received after, approved after (days from the session), total, women. One officer per woreda.
  const rows: [string, number, number, number, number | null, number | null, number | null, number, number][] = [
    ['1.1', 0, 1, -41, 0, 0, 2, 34, 21], ['1.2', 1, 1, -38, 1, 1, 2, 42, 24], ['1.1', 2, 1, -35, 1, 2, 5, 29, 17],
    ['2.1', 0, 2, -31, 0, 1, 3, 18, 7], ['1.1', 1, 2, -27, 1, 3, 4, 38, 22], ['1.2', 2, 1, -23, 0, 1, 2, 45, 27],
    ['1.1', 0, 3, -18, 3, 3, 5, 31, 19], ['2.1', 1, 1, -14, 1, 1, 3, 22, 8], ['1.2', 2, 3, -11, 0, 2, 4, 39, 23],
    ['1.1', 2, 2, -6, 1, 3, null, 36, 22], ['1.2', 1, 2, -5, 1, 4, null, 96, 51], ['1.1', 0, 2, -4, null, null, null, 0, 0],
  ]
  const log: LogLine[] = [], who3 = ['hawa', 'ali', 'kedija']
  const sessions = rows.map(([indicator, w, site, day, saved, got, ok, total, women], i): Session => {
    const id = 'S-' + String(i + 1).padStart(2, '0'), who = who3[w], name = people.find((p) => p.id === who)!.name
    const s: Session = { id, indicator, woreda: WOREDAS[w], site, officer: who, day: at(day, 0), due: at(day + 2, 0), record: null, firstSaved: null, receivedAt: null, approvedAt: null, returned: false, story: [{ by: 'mahlet', kind: 'plan', text: `Assigned to ${name}`, at: at(-44, 9, 10 + i) }] }
    log.push({ by: 'mahlet', text: `Planned a session for ${name}`, ref: id, at: at(-44, 9, 10 + i) })
    if (saved === null) return s
    const r: Rec = { held: true, date: at(day, 0), total, women, note: '', savedAt: at(day + saved, 16, 5 + i * 3) }
    s.record = r; s.firstSaved = r.savedAt; s.receivedAt = at(day + got!, 17, 20 + i * 2)
    if (i === 2) { // one session with a question and a correction, to show the full story
      const wrong = { ...r, total: 92 }, sent = at(day + 1, 17, 24), a = at(day + 2, 9, 12), b = at(day + 3, 15, 40)
      s.story.push({ by: who, kind: 'sent', text: describe(wrong), at: sent }, { by: 'dawit', kind: 'question', text: 'The total is 92, but the last community dialogue had 34 people. Can you check the sheet?', at: a }, { by: who, kind: 'answer', text: 'I typed the numbers in the wrong order. The sheet says 29.', at: b }, { by: who, kind: 'sent', text: `Changed from ${describe(wrong)} to ${describe(r)}`, at: b })
      s.receivedAt = b
      log.push({ by: who, text: 'Sent an update', ref: id, at: sent }, { by: 'dawit', text: 'Sent a question back', ref: id, at: a }, { by: who, text: 'Sent a corrected update', ref: id, at: b })
    } else { s.story.push({ by: who, kind: 'sent', text: describe(r), at: s.receivedAt }); log.push({ by: who, text: 'Sent an update', ref: id, at: s.receivedAt }) }
    if (ok !== null) { s.approvedAt = at(day + ok, 11, 4 + i * 4); s.story.push({ by: 'dawit', kind: 'approved', text: `Approved: ${describe(r)}`, at: s.approvedAt }); log.push({ by: 'dawit', text: 'Approved the update', ref: id, at: s.approvedAt }) }
    return s
  })
  log.sort((a, b) => (a.at < b.at ? -1 : 1))
  return { people, sessions, partners, reports: [], notices: [], log, phone: {}, baseline: {}, target: {}, from: at(-45, 0), to: at(5, 0), decision: '', decisionWhy: '', n: 12 }
}
const seedTalk = (): Talk => {
  const t = addDays(now(), 0), at = (n: number, h: number, m: number) => iso(addDays(t, n, h, m))
  return { seen: {}, msgs: [
    { room: 'team', by: 'mahlet', text: 'Good morning all. The partner report is due in nine days. Please send what is still on your phones.', at: at(-1, 8, 40) },
    { room: 'team', by: 'kedija', text: 'Everything from Afambo is sent.', at: at(-1, 9, 5) },
    { room: 'r:Gambella', by: 'gatluak', text: 'The health post is ready for the cooking demonstration. We still need a second speaker for the Nuer group.', at: at(-1, 15, 20) },
    { room: 'S-12', by: 'mahlet', text: 'Hawa, did the dialogue at site 2 go ahead?', at: at(-1, 10, 15) },
    { room: 'S-12', by: 'hawa', text: 'Yes, it did. The signal was gone there, I will send it today.', at: at(-1, 16, 50) },
  ] }
}

// ---- reading and writing
const KEY = 'flutter.align_demo_v1', TALK = 'align_talk_v1', DESK = 'align_desk_v1'
const mem: Record<string, string> = {} // used when the browser blocks storage
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return mem[k] ?? null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { mem[k] = v } }
const ses = (k: string, v?: string | null) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v) } catch { if (v === undefined) return mem[k] ?? null; v === null ? delete mem[k] : (mem[k] = v) } return null }
const good = (d: any): d is Db => d && ['people', 'sessions', 'partners', 'reports', 'notices', 'log'].every((k) => Array.isArray(d[k])) && d.sessions.length > 0 && typeof d.n === 'number' && typeof d.phone === 'object'

export let db: Db, talk: Talk, desk: Desk
const newDesk = (): Desk => { const d = addDays(now(), 0); return { ...seedDesk((n, h, m = 0) => iso(addDays(d, n, h, m))), org: seedOrg(), work: seedWork((n, h, m = 0) => iso(addDays(d, n, h, m))) } }
/** A browser that was here before the larger team: bring the new people and tasks, keep the rest. */
const grown = (k: Desk): Desk => { const org = { ...seedOrg(), ...k.org }; if (k.work) return { ...k, org }; const f = newDesk(); return { ...k, org, work: f.work, staff: [...k.staff, ...f.staff.filter((p) => !k.staff.some((x) => x.id === p.id))] } }
let version = 0
const heard = new Set<() => void>()
export const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f) } }
export const snapshot = () => version
const tell = () => { version++; heard.forEach((f) => f()) }
function pull() {
  try { const d = JSON.parse(JSON.parse(read(KEY)!)); db = good(d) ? d : seed() } catch { db = seed() }
  try { const t = JSON.parse(read(TALK)!); talk = Array.isArray(t.msgs) && t.seen ? t : seedTalk() } catch { talk = seedTalk() }
  try { const k = JSON.parse(read(DESK)!); desk = goodDesk(k) ? grown(k) : newDesk() } catch { desk = newDesk() }
}
/** The phone app stops at a name it does not know. When somebody of the larger team wrote in the shared record, the name goes with it, as an account that is switched off. */
const introduce = () => { const all = JSON.stringify(db); for (const p of desk.staff) if (all.includes(`"${p.id}"`) && !db.people.some((x) => x.id === p.id)) db.people.push({ id: p.id, name: p.name, role: 'director', active: false }) }
const push = () => { introduce(); sealLog(); write(KEY, JSON.stringify(JSON.stringify(db))); write(TALK, JSON.stringify(talk)); write(DESK, JSON.stringify(desk)) }
export function start(at?: () => Date) {
  if (at) clock = at
  pull(); remindAll(); push(); tell()
}
/** The whole record as one text, for a copy, and back again. */
export const copyText = () => JSON.stringify({ db, talk, desk })
export function restore(by: Person, text: string): string | null {
  if (!may(by, 'people')) return 'Only the IT administrator can bring a copy back.'
  try {
    const x = JSON.parse(text); if (!good(x.db) || !goodDesk(x.desk) || !Array.isArray(x.talk?.msgs) || x.db.people.some((p: Person) => !PHONE_ROLES.includes(p.role))) return 'This file is not a copy of this system.'
    db = x.db; talk = x.talk; desk = grown(x.desk); log(by, 'Brought a locked copy back', ''); push(); tell(); return null
  } catch { return 'This file is not a copy of this system.' }
}
export function reset() { db = seed(); talk = seedTalk(); desk = newDesk(); remindAll(); push(); tell() }
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === TALK || e.key === DESK || e.key === null) { pull(); tell() } })
  window.addEventListener('online', () => { sendHeld(); const p = user(); if (p) flush(p) })
}
/** Read the newest record, apply the rule, save. A rule answers with the reason when it says no. */
export function change(rule: () => string | null | void): string | null {
  pull(); const no = rule()
  if (no) return no
  push(); tell(); return null
}

// ---- who is signed in, for this browser tab only
/** The people of the shared record, and the desks that only the website has. */
export const everyone = () => [...db.people.filter((p) => !desk.staff.some((x) => x.id === p.id)), ...desk.staff]
export const gone = (id: string) => over(id)
export const allLog = () => [...db.log, ...desk.log].sort((a, b) => (a.at < b.at ? -1 : 1))
export const user = () => everyone().find((p) => p.id === ses('align_web') && p.active && !over(p.id)) ?? null
export function enter(id: string) {
  const p = everyone().find((x) => x.id === id)
  if (!p?.active) return 'This account is switched off. Ask the IT administrator.'
  if (over(id)) return 'The last day of this account has passed. Ask the IT administrator.'
  const no = change(() => log(p, 'Signed in', '')); ses('align_web', id); tell(); return no
}
export function leave() { const p = user(); if (p) change(() => log(p, 'Signed out', '')); ses('align_web', null); tell() }
/** Presenter tool of the demo: put this person at the desk without the sign in page. */
export const seat = (id: string) => { ses('align_web', id); tell() }
export const preparePhone = () => { ses('align_phone', ses('align_phone') ?? 'hawa'); ses('align_front', 'phone'); ses('align_split', null) }

// ---- reading
export const may = (p: Person | null, c: Can) => !!p && p.active && (RIGHTS[p.role].includes(c) || (p.role === 'exec' && STAND_IN.includes(c) && steppedIn(p)))
export const personName = (id: string) => everyone().find((p) => p.id === id)?.name ?? id
export const find = (id: string) => db.sessions.find((s) => s.id === id)
export const titleOf = (s: { indicator: string }) => INDICATORS.find((i) => i.id === s.indicator)!.session
export const placeOf = (s: Session) => `${s.woreda}, site ${s.site}`
export const num = (s: Session) => s.id.split('-').pop()!
export const statusOf = (s: Session): Status => s.approvedAt ? 'approved' : s.returned ? 'returned' : s.record ? 'review' : daysBetween(when(s.due), now()) > 0 ? 'missing' : 'planned'
export const countOf = (st: Status) => db.sessions.filter((s) => statusOf(s) === st).length
export const report = () => db.reports.at(-1) ?? null
export const partner = () => db.partners[0]
export const daysLeft = () => daysBetween(now(), when(partner().deadline))
export const describe = (r: Rec) => r.held ? `${r.total} people${r.women == null ? '' : `, ${r.women} women and girls`}, on ${short(r.date)}` : 'not held'
export const noticesOf = (p: Person): Notice[] => [...db.notices, ...desk.alerts].filter((n) => n.to === p.id).sort((a, b) => (a.at < b.at ? 1 : -1))

const t = () => iso(now())
export const notify = (to: string, title: string, text: string, ref: string) => { (desk.staff.some((x) => x.id === to) ? desk.alerts : db.notices).push({ to, title, text, ref, at: t(), seen: false }) }
export const notifyRole = (role: Role, title: string, text: string, ref: string) => everyone().filter((p) => p.role === role && p.active).forEach((p) => notify(p.id, title, text, ref))
export const log = (p: Person, text: string, ref: string) => { (desk.staff.some((x) => x.id === p.id) ? desk.log : db.log).push({ by: p.id, text, ref, at: t() }) }
const line = (s: Session, by: string, kind: string, text: string) => { s.story.push({ by, kind, text, at: t() }) }
export const seeNotices = (p: Person) => { if (noticesOf(p).some((n) => !n.seen)) change(() => { [...db.notices, ...desk.alerts].forEach((n) => { if (n.to === p.id) n.seen = true }) }) }

// ---- field officer
/** Contact details of a person must never travel in a note. */
export const hasContact = (s: string) => /((?:\d[\s().-]?){9,})|(\S+@\S+\.\S+)/.test(s)
export const NO_CONTACT = 'Remove phone numbers and email addresses from the text.'
export function checkRecord(s: Session, r: Rec, answer: string) {
  if (daysBetween(now(), when(r.date)) > 0) return 'The date is in the future.'
  if (daysBetween(when(db.from), when(r.date)) < 0 || daysBetween(when(r.date), when(db.to)) < 0) return 'The date is outside the reporting period.'
  if (r.held && !(Number.isInteger(r.total) && r.total >= 1)) return 'Enter the total attendance.'
  if (r.held && r.total > 2000) return 'Check the total attendance. It is above 2,000.'
  if (r.women != null && !(Number.isInteger(r.women) && r.women >= 0 && r.women <= r.total)) return 'Women and girls cannot be more than the total.'
  if (!r.held && !r.note.trim()) return 'Write why the session did not take place.'
  if (hasContact(r.note) || hasContact(answer)) return NO_CONTACT
  if (s.returned && !answer.trim()) return 'Write an answer to the reviewer.'
  return null
}
export const save = (by: Person, id: string, r: Rec, answer = '', online = true) => change(() => {
  const s = find(id)
  if (!s || !may(by, 'record') || s.officer !== by.id) return 'This session is not assigned to you.'
  if (['review', 'approved'].includes(statusOf(s))) return 'This update is already with the office.'
  const no = checkRecord(s, r, answer); if (no) return no
  db.phone[id] = { officer: by.id, record: r, answer: answer.trim() }
  if (online) sync(by)
})
export const flush = (by: Person) => { if (Object.values(db.phone).some((q) => q.officer === by.id)) change(() => sync(by)) }
function sync(by: Person) {
  for (const [id, q] of Object.entries(db.phone).filter(([, q]) => q.officer === by.id)) {
    delete db.phone[id]
    const s = find(id), r = q.record; if (!s) continue
    if (s.officer !== by.id || ['review', 'approved'].includes(statusOf(s))) { notify(by.id, 'Update not used', 'This session was changed by the office before your update arrived.', id); continue }
    const old = s.record
    if (q.answer) line(s, by.id, 'answer', q.answer)
    line(s, by.id, 'sent', old ? `Changed from ${describe(old)} to ${describe(r)}` : describe(r))
    s.record = r; s.returned = false; s.receivedAt = t(); s.firstSaved ??= r.savedAt
    log(by, old ? 'Sent a corrected update' : 'Sent an update', id)
    notifyRole('reviewer', 'Ready to review', `${titleOf(s)}, ${placeOf(s)}`, id)
  }
}

// ---- coordinator
export const plan = (by: Person, v: { indicator: string; woreda: string; site: number; officer: string; day: Date; due: Date }) => change(() => {
  if (!may(by, 'plan')) return 'Only the project coordinator can plan sessions.'
  const o = db.people.find((p) => p.id === v.officer && p.active && p.role === 'officer')
  if (!o) return 'Choose an active community mobilizer.'
  if (isNaN(+v.day) || isNaN(+v.due)) return 'Choose both days.'
  if (!(Number.isInteger(v.site) && v.site >= 1 && v.site <= 99)) return 'Write the site as a number.'
  if (desk.sites.some((x) => x.woreda === v.woreda && x.site === v.site && x.state === 'closed')) return 'This place is closed now. Open it on the page Places first, or choose another site.'
  if (daysBetween(v.day, v.due) < 0) return 'The update cannot be due before the session.'
  if (daysBetween(when(db.from), v.day) < 0 || daysBetween(v.day, when(db.to)) < 0) return `Choose a day inside the reporting period, until ${short(db.to)}.`
  if (daysBetween(now(), v.due) < 0) return 'The due date has already passed.'
  if (db.sessions.some((s) => s.indicator === v.indicator && s.woreda === v.woreda && s.site === v.site && daysBetween(when(s.day), v.day) === 0)) return 'This session is already planned for that day.'
  const s: Session = { id: 'S-' + String(++db.n).padStart(2, '0'), indicator: v.indicator, woreda: v.woreda, site: v.site, officer: o.id, day: iso(v.day), due: iso(v.due), record: null, firstSaved: null, receivedAt: null, approvedAt: null, returned: false, story: [] }
  line(s, by.id, 'plan', `Assigned to ${o.name}`); db.sessions.push(s)
  notify(o.id, 'New session', `${titleOf(s)}, ${placeOf(s)}. Update due ${short(s.due)}.`, s.id); log(by, `Planned a session for ${o.name}`, s.id)
})
export const reassign = (by: Person, id: string, officer: string) => change(() => {
  const s = find(id), o = db.people.find((p) => p.id === officer && p.active && p.role === 'officer')
  if (!may(by, 'plan')) return 'Only the project coordinator can change the officer.'
  if (!s || !o) return 'Choose an active community mobilizer.'
  if (s.record) return 'An update has already arrived for this session.'
  if (s.officer === officer) return
  notify(s.officer, 'Session moved', `${titleOf(s)}, ${placeOf(s)} is now with ${o.name}.`, id); s.officer = officer
  line(s, by.id, 'plan', `Moved to ${o.name}`); notify(officer, 'New session', `${titleOf(s)}, ${placeOf(s)}. Update due ${short(s.due)}.`, id); log(by, `Moved the session to ${o.name}`, id)
})
export const remind = (by: Person, id: string) => change(() => {
  const s = find(id)
  if (!may(by, 'plan')) return 'Only the project coordinator can send reminders.'
  if (!s || (s.record && !s.returned)) return 'Nothing is needed from the officer.'
  notify(s.officer, 'Your update is needed', `${titleOf(s)}, ${placeOf(s)}. It was due ${short(s.due)}.`, id)
  line(s, by.id, 'reminder', `Reminder sent to ${personName(s.officer)}`); log(by, `Sent a reminder to ${personName(s.officer)}`, id)
})
/** Automatic reminders, at most one a day for each session, always to the person who must act. */
function remindAll() {
  const today = iso(addDays(now(), 0)), once = (to: string, title: string, text: string, ref: string) => { if (!db.notices.some((n) => n.to === to && n.ref === ref && n.title === title && n.at >= today)) notify(to, title, text, ref) }
  for (const s of db.sessions) {
    const what = `${titleOf(s)}, ${placeOf(s)}`, st = statusOf(s), wait = s.receivedAt ? daysBetween(when(s.receivedAt), now()) : 0
    if (st === 'missing') { once(s.officer, 'Update overdue', `${what}. It was due ${short(s.due)}.`, s.id); db.people.filter((p) => p.role === 'coordinator' && p.active).forEach((p) => once(p.id, 'No update yet', `${what}, with ${personName(s.officer)}.`, s.id)) }
    if (st === 'review' && wait >= 2) db.people.filter((p) => p.role === 'reviewer' && p.active).forEach((p) => once(p.id, 'Waiting for your review', `${what}, for ${wait} days.`, s.id))
  }
}

// ---- reviewer
export const usual = (s: Session) => db.sessions.filter((o) => o.id !== s.id && o.approvedAt && o.record!.held && o.indicator === s.indicator).map((o) => o.record!.total).sort((a, b) => a - b)
/** Far outside the size this kind of session usually has. */
export const isOdd = (n: number, u: number[]) => n > u.at(-1)! * 1.6 || n < u[0] * 0.4
/** Automatic checks. They point, the reviewer decides. */
export function checks(s: Session): [boolean, string][] {
  const r = s.record; if (!r) return []
  const off = Math.abs(daysBetween(when(s.day), when(r.date))), out: [boolean, string][] = [[off <= 3, off === 0 ? 'Held on the planned day' : `Held ${off} ${off === 1 ? 'day' : 'days'} away from the plan`]]
  if (!r.held) return [...out, [false, 'The session did not take place, so it adds no people']]
  const twin = db.sessions.find((o) => o.id !== s.id && o.record?.held && o.woreda === s.woreda && o.site === s.site && o.indicator === s.indicator && daysBetween(when(o.record.date), when(r.date)) === 0)
  out.push([!twin, twin ? `Same place and day as ${twin.id}` : 'No other update for this place and day'], [r.women != null, r.women == null ? 'Women and girls were not counted' : 'Women and girls fit inside the total'])
  const u = usual(s)
  if (u.length < 2) out.push([true, 'Not enough earlier sessions to compare'])
  else { const odd = isOdd(r.total, u); out.push([!odd, odd ? `${r.total} people is unusual. Approved sessions of this kind had ${u[0]} to ${u.at(-1)}` : `In line with approved sessions of this kind, ${u[0]} to ${u.at(-1)}`]) }
  if (r.total < SMALL) out.push([false, `Fewer than ${SMALL} people. The report hides groups this small`])
  return out
}
export const approve = (by: Person, id: string) => change(() => {
  const s = find(id)
  if (!may(by, 'review')) return 'Only the MERL officer can approve.'
  if (!s || statusOf(s) !== 'review') return 'This update is not waiting for review.'
  s.approvedAt = t(); line(s, by.id, 'approved', `Approved: ${describe(s.record!)}`); notify(s.officer, 'Approved', `${titleOf(s)}, ${placeOf(s)}`, id)
  if (db.sessions.every((x) => x.approvedAt)) notifyRole('reporting', 'All sessions are approved', 'The partner report can be completed.', 'report')
  log(by, 'Approved the update', id)
})
export const ask = (by: Person, id: string, question: string) => change(() => {
  const s = find(id), q = question.trim()
  if (!may(by, 'review')) return 'Only the MERL officer can send a question.'
  if (q.length < 8) return 'Write a clear question for the officer.'
  if (hasContact(q)) return NO_CONTACT
  if (!s || !['review', 'approved'].includes(statusOf(s))) return 'This update is not with the reviewer.'
  const was = statusOf(s) === 'approved'; s.returned = true; s.approvedAt = null; line(s, by.id, 'question', q)
  if (was) { line(s, by.id, 'reopened', 'Approval removed'); notifyRole('reporting', 'An approved figure was reopened', `${titleOf(s)}, ${placeOf(s)}. Update the draft before sharing.`, id) }
  notify(s.officer, 'The reviewer has a question', q, id); log(by, was ? 'Reopened an approved update' : 'Sent a question back', id)
})

// ---- report
const small = (n: number) => n > 0 && n < SMALL
export const peopleHidden = (l: ReportLine) => small(l.people)
export const womenHidden = (l: ReportLine) => peopleHidden(l) || small(l.women) || small(l.people - l.women)
/** A total next to one hidden line would give the hidden number away, so it is hidden too. */
export const totalHidden = (r: { lines: ReportLine[] }) => r.lines.some(peopleHidden)
export const womenTotalHidden = (r: { lines: ReportLine[] }) => r.lines.some((l) => womenHidden(l) || l.noSplit > 0)
export const liveLines = (): ReportLine[] => INDICATORS.map((i) => {
  const all = db.sessions.filter((s) => s.indicator === i.id), ok = all.filter((s) => s.approvedAt), held = ok.filter((s) => s.record!.held)
  return { indicator: i.id, planned: all.length, held: held.length, notHeld: ok.length - held.length, people: held.reduce((n, s) => n + s.record!.total, 0), women: held.reduce((n, s) => n + (s.record!.women ?? 0), 0), noSplit: held.filter((s) => s.record!.women == null).length }
})
export const sum = (l: ReportLine[], k: 'planned' | 'held' | 'people' | 'women' | 'noSplit') => l.reduce((n, x) => n + x[k], 0)
const left = () => Object.fromEntries(db.sessions.filter((s) => !s.approvedAt).map((s) => [s.id, STATUS[statusOf(s)]]))
const sameLeft = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k])
export function stale() { const r = report(); if (!r) return false; return !sameLeft(r.left, left()) || liveLines().some((l, i) => (Object.keys(l) as (keyof ReportLine)[]).some((k) => l[k] !== r.lines[i][k])) }
export const editable = () => ['draft', 'returned'].includes(report()?.status ?? '')
export const makeDraft = (by: Person) => change(() => {
  if (!may(by, 'report')) return 'Only the reporting lead can make a draft.'
  if (!countOf('approved')) return 'No approved sessions yet.'
  const old = report(); if (old?.status === 'sent') return 'The report is with the director. Wait for the answer.'
  db.reports.push({ version: (old?.version ?? 0) + 1, madeAt: t(), madeBy: by.id, lines: liveLines(), left: left(), summary: old?.summary ?? '', comment: '', status: 'draft', hours: old?.hours ?? null, approvedBy: null, sharedAt: null })
  log(by, `Made report draft ${report()!.version}`, 'report')
})
export const saveText = (by: Person, summary: string, hours: number | null) => change(() => {
  if (!may(by, 'report') || !editable()) return 'This version can no longer be changed.'
  if (hasContact(summary)) return NO_CONTACT
  if (hours != null && !(hours >= 0 && hours <= 500)) return 'Check the hours.'
  Object.assign(report()!, { summary: summary.trim(), hours })
})
export const sendReport = (by: Person) => change(() => {
  const r = report()
  if (!may(by, 'report') || !editable() || !r) return 'There is no draft to send.'
  if (stale()) return 'Figures changed after this draft. Make a new draft first.'
  if (!r.summary) return 'Write the short summary for the partner first.'
  r.status = 'sent'; r.comment = ''; notifyRole('director', 'Report waiting for you', `Version ${r.version} for ${partner().name}`, 'report'); log(by, `Sent report version ${r.version} for approval`, 'report')
})
export const decideReport = (by: Person, yes: boolean, why = '') => change(() => {
  const r = report()
  if (!may(by, 'signOff')) return 'Only the programme director can decide.'
  if (r?.status !== 'sent') return 'No report is waiting.'
  if (yes && r.madeBy === by.id) return 'You made this draft yourself, so somebody else must approve it.'
  if (yes && stale()) return 'Figures changed after this version. Send it back for a new draft.'
  if (!yes && why.trim().length < 5) return 'Write what must change.'
  r.status = yes ? 'approved' : 'returned'; r.comment = why.trim(); r.approvedBy = yes ? by.id : null
  notifyRole('reporting', yes ? 'Report approved' : 'Report sent back', yes ? `Version ${r.version} can be shared.` : why.trim(), 'report'); log(by, `${yes ? 'Approved' : 'Sent back'} report version ${r.version}`, 'report')
})
export const markShared = (by: Person) => change(() => {
  const r = report()
  if (!may(by, 'report') || r?.status !== 'approved') return 'The director must approve the report first.'
  if (stale()) return 'Figures changed after approval. Make a new draft.'
  r.status = 'shared'; r.sharedAt = t(); log(by, `Marked report version ${r.version} as shared`, 'report')
})
export const logExport = (by: Person, what: string) => change(() => log(by, `Exported ${what}`, 'report'))
export function csv(r: Report) {
  const safe = (v: unknown) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"` }
  const rows: unknown[][] = [['Indicator', 'What is counted', 'Sessions planned', 'Sessions held', 'People', 'Women and girls'], ...r.lines.map((l) => { const i = INDICATORS.find((x) => x.id === l.indicator)!; return [i.id, i.text, l.planned, l.held, peopleHidden(l) ? `Fewer than ${SMALL}` : l.people, womenHidden(l) ? 'Hidden' : l.noSplit ? `${l.women}, not counted in ${l.noSplit}` : l.women] })]
  rows.push(['Total', '', sum(r.lines, 'planned'), sum(r.lines, 'held'), totalHidden(r) ? 'Hidden' : sum(r.lines, 'people'), womenTotalHidden(r) ? 'Hidden' : sum(r.lines, 'women')])
  return '\ufeff' + rows.map((x) => x.map(safe).join(',')).join('\r\n')
}

// ---- partners, people, pilot
export const addPartner = (by: Person, x: { name: string; contact: string; agreement: string; ends: Date; deadline: Date; rhythm: string }) => change(() => {
  const n = x.name.trim()
  if (!may(by, 'partners')) return 'You cannot change the partner register.'
  if (n.length < 3) return 'Write a name.'
  if (db.partners.some((p) => p.name.toLowerCase() === n.toLowerCase())) return 'This name is already in the list.'
  if (!x.contact.trim()) return 'Name the responsible contact.'
  if (hasContact([n, x.contact, x.agreement].join(' '))) return 'Write the role of the contact, not a phone number or email.'
  if (isNaN(+x.deadline) || daysBetween(now(), x.deadline) < 0) return 'Choose a day from today on.'
  if (isNaN(+x.ends) || daysBetween(x.deadline, x.ends) < 0) return 'The deadline is after the agreement ends.'
  let i = db.partners.length + 1; while (db.partners.some((p) => p.id === 'p' + i)) i++
  db.partners.push({ id: 'p' + i, name: n.slice(0, 60), contact: x.contact.trim().slice(0, 60), agreement: x.agreement.trim().slice(0, 60) || 'Agreement', ends: iso(x.ends), deadline: iso(x.deadline), format: 'Indicator table and short summary', rhythm: x.rhythm }); log(by, `Added the partner ${n}`, '')
})
export const savePartner = (by: Person, id: string, contact: string, deadline: Date) => change(() => {
  const p = db.partners.find((x) => x.id === id)
  if (!may(by, 'partners') || !p) return 'You cannot change the partner register.'
  if (!contact.trim()) return 'Name the responsible contact.'
  if (hasContact(contact)) return 'Write the role of the contact, not a phone number or email.'
  if (isNaN(+deadline)) return 'Choose the deadline.'
  if (daysBetween(deadline, when(p.ends)) < 0) return 'The deadline is after the agreement ends.'
  const moved = daysBetween(when(p.deadline), deadline) !== 0
  if (moved) log(by, `Moved the deadline of ${p.name} from ${short(p.deadline)} to ${short(deadline)}`, '')
  if (contact.trim() !== p.contact) log(by, `Changed the contact of ${p.name}`, '')
  p.contact = contact.trim(); p.deadline = iso(deadline)
  if (moved) db.people.filter((x) => x.active && x.id !== by.id && (may(x, 'report') || may(x, 'plan'))).forEach((x) => notify(x.id, 'Deadline changed', `${p.name}: ${long(deadline)}`, ''))
})
export const setActive = (by: Person, id: string, on: boolean) => change(() => {
  const p = everyone().find((x) => x.id === id)
  if (!may(by, 'people') || !p) return 'Only the IT administrator can change access.'
  if (id === by.id) return 'You cannot switch off your own account.'
  p.active = on
  const open = db.sessions.filter((s) => s.officer === id && (!s.record || s.returned)).length
  if (!on && open) notifyRole('coordinator', `${p.name} has no access now`, `${open} open ${open === 1 ? 'session needs' : 'sessions need'} another officer or an answer.`, '')
  log(by, `Switched ${on ? 'on' : 'off'} access for ${p.name}`, '')
})
export interface Measure { id: string; name: string; unit: string; value: number | null; how: string; lower?: boolean }
export function measures(): Measure[] {
  const all = db.sessions, due = all.filter((s) => s.record || daysBetween(when(s.due), now()) > 0), sent = all.filter((s) => s.record)
  const onTime = due.filter((s) => s.firstSaved && daysBetween(when(s.firstSaved), when(s.due)) >= 0).length, back = sent.filter((s) => s.story.some((l) => l.kind === 'question')).length
  const waits = all.filter((s) => s.approvedAt).map((s) => Math.floor((+when(s.approvedAt!) - +when(s.receivedAt!)) / 6e4) / 60).sort((a, b) => a - b), m = waits.length >> 1
  const had = new Set(all.map((s) => s.officer)).size, active = new Set(sent.map((s) => s.officer)).size, share = (a: number, b: number) => (b ? (a * 100) / b : null)
  return [
    { id: 'time', name: 'Updates recorded on time', unit: '%', value: share(onTime, due.length), how: `${onTime} of ${due.length} sessions that were due. The time counts from saving on the phone, so a late signal is not a late officer.` },
    { id: 'hours', name: 'Hours spent on the report', unit: 'h', value: report()?.hours ?? null, how: 'Entered by the reporting lead on the report page.', lower: true },
    { id: 'wait', name: 'Median time to approval', unit: 'h', value: !waits.length ? null : waits.length % 2 ? waits[m] : (waits[m - 1] + waits[m]) / 2, how: `From arrival in the office to approval, ${waits.length} sessions.`, lower: true },
    { id: 'back', name: 'Updates sent back', unit: '%', value: share(back, sent.length), how: `${back} of ${sent.length} updates needed a correction or an answer.`, lower: true },
    { id: 'staff', name: 'Officers who sent updates', unit: '%', value: share(active, had), how: `${active} of ${had} assigned officers.` },
  ]
}
export const setNumbers = (by: Person, id: string, base: number | null, goal: number | null) => change(() => {
  if (!may(by, 'pilot')) return 'Only the programme director can set these.'
  for (const v of [base, goal]) if (v != null && !(v >= 0 && v <= (id === 'hours' || id === 'wait' ? 1000 : 100))) return 'Check the number.'
  base == null ? delete db.baseline[id] : (db.baseline[id] = base); goal == null ? delete db.target[id] : (db.target[id] = goal)
  log(by, 'Set the baseline or target for a pilot measure', '')
})
export const decide = (by: Person, what: string, why: string) => change(() => {
  if (!may(by, 'pilot')) return 'Only the programme director can decide.'
  if (why.trim().length < 5) return 'Write the reason.'
  db.decision = what; db.decisionWhy = why.trim(); log(by, `Pilot decision: ${what}`, '')
})

// ---- talk. A room is the whole team, the report, or one session. People only see the rooms their work needs.
export function rooms(p: Person): string[] {
  const s = p.role === 'officer' ? db.sessions.filter((x) => x.officer === p.id) : ['coordinator', 'reviewer', 'director', 'exec'].includes(p.role) ? db.sessions : []
  return ['team', ...(['admin', 'board'].includes(p.role) ? [] : regionsOf(p).map((r) => 'r:' + r.id)), ...(['reviewer', 'reporting', 'director', 'exec'].includes(p.role) ? ['report'] : []), ...s.map((x) => x.id)]
}
export const msgsIn = (room: string) => talk.msgs.filter((m) => m.room === room)
export const unreadIn = (p: Person, room: string) => msgsIn(room).filter((m) => m.by !== p.id && m.at > (talk.seen[`${p.id}|${room}`] ?? '')).length
export const unreadTalk = (p: Person) => rooms(p).reduce((n, r) => n + unreadIn(p, r), 0)
export const seeRoom = (p: Person, room: string) => { if (unreadIn(p, room)) change(() => { talk.seen[`${p.id}|${room}`] = t() }) }
export const say = (p: Person, room: string, text: string) => change(() => {
  if (!rooms(p).includes(room)) return 'You are not part of this conversation.'
  if (!text.trim()) return 'Write a message first.'
  if (hasContact(text)) return NO_CONTACT
  talk.msgs.push({ room, by: p.id, text: text.trim().slice(0, 600), at: t() })
})
pull()
