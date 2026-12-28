// The rules behind the tools of each desk. Same habit as store.ts: a rule answers with the reason when it says no.
import * as S from './store'
import * as W from './work'
import type { Kind, Voice, More, Gate, Tally } from './desk'
import { openAsks, mustTell } from './org'

const { change, iso, now, when, daysBetween, hasContact, NO_CONTACT } = S
const t = () => iso(now())
/** Sample limits, each one is set by the donor agreement or the team before real use. */
export const LIMIT = { answer: 5, group: 30, off: 10, low: 90, high: 110, site: 7 }
export const TOPICS = ['Health', 'Religion', 'Law', 'Marriage and school', 'Time and place', 'How we use the numbers', 'Something else']
export const GROUPS = ['Elders and clan leaders', 'Religious leaders', 'Local leaders', 'Mothers and caregivers', 'Men', 'Youth', 'Teachers and students', 'Several groups']
export const SHARES = ['A few people', 'About half', 'Most of the group', 'Not sure']

// ---- community mobilizer
export const myWoreda = (p: S.Person) => S.db.sessions.find((s) => s.officer === p.id)?.woreda ?? S.desk.org.area[p.id] ?? S.WOREDAS[0]
export const groupLate = (g: { last: string | null }) => !g.last || daysBetween(when(g.last), now()) > LIMIT.group
export const meet = (by: S.Person, id: string, next: string) => change(() => {
  const g = S.desk.groups.find((x) => x.id === id)
  if (!S.may(by, 'voice') || !g || g.woreda !== myWoreda(by)) return 'This group belongs to another woreda.'
  if (next && !(daysBetween(now(), S.fromDay(next)) > 0)) return 'The next meeting must be after today.'
  g.last = t(); g.next = next ? iso(S.fromDay(next)) : null; S.log(by, `Met the group ${g.name}, ${g.woreda}`, '')
})
export const addGroup = (by: S.Person, name: string, next: string) => change(() => {
  const n = name.trim(), woreda = myWoreda(by)
  if (!S.may(by, 'voice')) return 'Only the community mobilizer can add a group.'
  if (n.length < 4) return 'Write a name.'
  if (hasContact(n)) return NO_CONTACT
  if (S.desk.groups.some((g) => g.woreda === woreda && g.name.toLowerCase() === n.toLowerCase())) return 'This name is already in the list.'
  if (next && !(daysBetween(now(), S.fromDay(next)) > 0)) return 'The next meeting must be after today.'
  S.desk.groups.push({ id: 'g' + ++S.desk.n + 'n', woreda, name: n.slice(0, 60), last: null, next: next ? iso(S.fromDay(next)) : null }); S.log(by, `Added the group ${n}, ${woreda}`, '')
})
export const addAnswer = (by: S.Person, topic: string, q: string, a: string) => change(() => {
  if (!S.may(by, 'answer')) return 'Your work does not include answering.'
  if (!TOPICS.includes(topic)) return 'Choose what it is about.'
  if (q.trim().length < 8) return 'Write the question.'
  if (a.trim().length < 10) return 'Write an answer they can use.'
  if (hasContact(q + ' ' + a)) return NO_CONTACT
  if (S.desk.book.some((b) => b.q.toLowerCase() === q.trim().toLowerCase())) return 'This question has an answer already.'
  S.desk.book.push({ id: 'B-' + ++S.desk.n, topic, q: q.trim().slice(0, 200), a: a.trim().slice(0, 500), from: 'Our team', url: '', first: 'New from our team. A second person has not checked it yet.' }); S.log(by, 'Added a ready answer', '')
})
const plain: More = { topic: 'Something else', group: 'Several groups', share: 'Not sure', site: null, session: '', soon: false }
export const addVoice = (by: S.Person, kind: Kind, way: string, text: string, harm: boolean | null, more: Partial<More> = {}) => change(() => {
  if (!S.may(by, 'voice')) return 'Only a community mobilizer can write feedback.'
  if (harm === null) return 'Answer the safety question first.'
  if (harm) return 'Do not write this here. Tell the safeguarding focal person.'
  if (text.trim().length < 8) return 'Write what the community said.'
  if (hasContact(text)) return NO_CONTACT
  const m = { ...plain, ...more }, said = text.trim().slice(0, 300), s = m.session ? S.find(m.session) : undefined
  if (m.session && s?.officer !== by.id) return 'Choose one of your own sessions.'
  if (s) m.site = s.site
  S.desk.voices.push({ ...m, id: 'V-' + ++S.desk.n, woreda: myWoreda(by), by: by.id, kind, way, text: said, at: t(), answer: '', answeredAt: null, toldAt: null, story: [{ by: by.id, kind: 'written', text: said, at: t() }] })
  S.notifyRole('coordinator', 'Feedback from the community', `${myWoreda(by)}: ${said.slice(0, 90)}`, ''); S.log(by, 'Wrote down community feedback', '')
})
export interface Promise1 { text: string; owner: string; due: Date }
export const answerVoice = (by: S.Person, id: string, text: string, promise?: Promise1, keep = false) => change(() => {
  const v = S.desk.voices.find((x) => x.id === id)
  if (!S.may(by, 'answer') || !v) return 'Only the project coordinator can answer.'
  if (v.answeredAt) return 'This is already answered.'
  if (text.trim().length < 8) return 'Write an answer the mobilizer can read out.'
  if (hasContact(text)) return NO_CONTACT
  if (promise) { const no = badAction(promise.text, promise.owner, promise.due); if (no) return no }
  v.answer = text.trim().slice(0, 300); v.answeredAt = t(); v.story.push({ by: by.id, kind: 'answered', text: v.answer, at: t() })
  if (promise) pushAction(by, promise.text, promise.owner, promise.due, v.id)
  if (keep) S.desk.book.push({ id: 'B-' + ++S.desk.n, topic: v.topic, q: v.text, a: v.answer, from: 'Our team', url: '', first: '' })
  S.notify(v.by, 'Answer for the community', v.answer, ''); S.log(by, 'Answered community feedback', '')
})
/** The answer reached the people who asked. When it did not help them, the question goes back to the coordinator. */
export const tellVoice = (by: S.Person, id: string, enough = true, words = '') => change(() => {
  const v = S.desk.voices.find((x) => x.id === id)
  if (!v || v.by !== by.id || !v.answeredAt || v.toldAt) return 'There is no answer to pass on.'
  if (hasContact(words)) return NO_CONTACT
  if (!enough && words.trim().length < 8) return 'Write what they still want to know.'
  if (enough) { v.toldAt = t(); v.story.push({ by: by.id, kind: 'told', text: words.trim() || 'Told in the next session', at: t() }); S.log(by, 'Told the community the answer', ''); return }
  v.answer = ''; v.answeredAt = null; v.at = t(); v.story.push({ by: by.id, kind: 'again', text: words.trim().slice(0, 300), at: t() })
  S.notifyRole('coordinator', 'The answer was not enough', `${v.woreda}: ${words.trim().slice(0, 90)}`, ''); S.log(by, 'Asked for a better answer', '')
})
/** Earlier questions and prepared answers about the same subject. */
export const likeVoice = (v: Voice) => ({ book: S.desk.book.filter((b) => b.topic === v.topic), before: S.desk.voices.filter((x) => x.id !== v.id && x.topic === v.topic && x.answeredAt) })
export const answerBy = (v: { at: string }) => iso(S.addDays(when(v.at), LIMIT.answer))
export const voiceState = (v: { at: string; answeredAt: string | null; toldAt: string | null }) => v.toldAt ? 'closed' : v.answeredAt ? 'tell' : daysBetween(when(v.at), now()) > LIMIT.answer ? 'late' : 'open'
export const monthOf = (p: S.Person) => {
  const l = S.db.sessions.filter((s) => s.officer === p.id), held = l.filter((s) => s.record?.held), vs = S.desk.voices.filter((v) => v.by === p.id), g = S.desk.groups.filter((x) => x.woreda === myWoreda(p))
  return { planned: l.length, held: held.length, people: held.reduce((n, s) => n + s.record!.total, 0), women: held.reduce((n, s) => n + (s.record!.women ?? 0), 0), voices: vs.length, told: vs.filter((v) => v.toldAt).length, groups: g.length, met: g.filter((x) => x.last).length }
}
export const sendMonth = (by: S.Person, text: string) => change(() => {
  if (!S.may(by, 'voice')) return 'Only a community mobilizer writes this report.'
  if (text.trim().length < 10) return 'Write one or two sentences for the coordinator.'
  if (hasContact(text)) return NO_CONTACT
  S.desk.months[by.id] = { text: text.trim().slice(0, 600), at: t() }; S.notifyRole('coordinator', 'Activity report arrived', `${by.name}, ${myWoreda(by)}`, ''); S.log(by, 'Sent the activity report', '')
})
export const remindMonth = (by: S.Person, id: string) => change(() => {
  if (!S.may(by, 'plan')) return 'Only the project coordinator can send reminders.'
  if (S.desk.months[id]) return 'This report has already arrived.'
  S.notify(id, 'Activity report needed', 'Please send your short report for this period.', ''); S.log(by, `Asked ${S.personName(id)} for the activity report`, '')
})

// ---- MERL officer
export const progress = () => S.liveLines().map((l) => { const goal = S.desk.goals[l.indicator] ?? 0, wait = S.db.sessions.filter((s) => s.indicator === l.indicator && S.statusOf(s) === 'review').reduce((n, s) => n + (s.record?.held ? s.record.total : 0), 0), pct = goal ? (l.people / goal) * 100 : null; return { id: l.indicator, goal, people: l.people, wait, pct, off: pct != null && Math.abs(pct - 100) > LIMIT.off, why: S.desk.why[l.indicator] ?? '' } })
export const setGoal = (by: S.Person, id: string, goal: number, why: string) => change(() => {
  if (!S.may(by, 'check')) return 'Only the MERL officer can change targets.'
  if (!(Number.isInteger(goal) && goal >= 1 && goal <= 100000)) return 'Write the target as a whole number.'
  if (hasContact(why)) return NO_CONTACT
  if (goal !== S.desk.goals[id]) S.log(by, `Changed the target of ${id} from ${S.desk.goals[id]} to ${goal}`, '')
  if (why.trim() !== (S.desk.why[id] ?? '')) S.log(by, `Explained the difference on ${id}`, '')
  S.desk.goals[id] = goal; S.desk.why[id] = why.trim()
})
/** Recounted divided by reported. Below 100 percent means the report said too much. */
export const factor = (r: { reported: number; found: number }) => (r.found / r.reported) * 100
export const inRange = (r: { reported: number; found: number }) => { const f = factor(r); return f >= LIMIT.low && f <= LIMIT.high }
/** The next sheet to recount: an approved session from the woreda with the fewest recounts. */
export function nextSheet() {
  const n = (w: string) => S.desk.recounts.filter((r) => S.find(r.session)?.woreda === w).length
  return S.db.sessions.filter((s) => s.approvedAt && s.record!.held && !S.desk.recounts.some((r) => r.session === s.id)).sort((a, b) => n(a.woreda) - n(b.woreda) || (a.day < b.day ? -1 : 1))[0]
}
export const recount = (by: S.Person, id: string, found: number, note: string) => change(() => {
  const s = S.find(id)
  if (!S.may(by, 'check')) return 'Only the MERL officer can recount.'
  if (!s?.approvedAt || !s.record!.held) return 'Only an approved session can be recounted.'
  if (!(Number.isInteger(found) && found >= 0 && found <= 2000)) return 'Write how many people the sheet shows.'
  if (hasContact(note)) return NO_CONTACT
  if (found !== s.record!.total && note.trim().length < 5) return 'The sheet and the record differ. Write why.'
  S.desk.recounts = [...S.desk.recounts.filter((r) => r.session !== id), { session: id, reported: s.record!.total, found, note: note.trim(), by: by.id, at: t() }]; S.log(by, 'Compared the record with the attendance sheet', id)
})

// ---- finance officer
export const timeGone = () => Math.min(100, Math.max(0, (daysBetween(when(S.db.from), now()) / daysBetween(when(S.db.from), when(S.db.to))) * 100))
export const budget = () => S.desk.budget.map((b) => { const spent = b.other + (b.id === 'sessions' ? S.desk.costs.reduce((n, c) => n + c.amount, 0) : 0), pct = (spent / b.plan) * 100; return { ...b, spent, pct, off: Math.abs(pct - timeGone()) > LIMIT.off } })
export const birr = (n: number) => Math.round(n).toLocaleString('en-US')
export const costState = (c: { session: string; paper: boolean }) => { const s = S.find(c.session); return !s?.record ? 'noupdate' : !c.paper ? 'nopaper' : !s.approvedAt ? 'wait' : 'closed' }
export const gotPaper = (by: S.Person, id: string) => change(() => {
  const c = S.desk.costs.find((x) => x.session === id)
  if (!S.may(by, 'money') || !c) return 'Only the finance officer can do this.'
  if (!S.find(id)?.record) return 'The session has no update yet, so the money cannot be closed.'
  c.paper = true; S.log(by, 'Received the receipts', id)
})
export const askPaper = (by: S.Person, id: string) => change(() => {
  const s = S.find(id), c = S.desk.costs.find((x) => x.session === id)
  if (!S.may(by, 'money') || !s || !c || c.paper) return 'Nothing is missing here.'
  S.notify(s.officer, 'Receipts needed', `${S.titleOf(s)}, ${S.placeOf(s)}`, id); S.log(by, `Asked ${S.personName(s.officer)} for receipts`, id)
})
const money = (n: number) => Number.isFinite(n) && n >= 1 && n <= 5e7
const NOT_FINANCE = 'Only the finance desk can write this.'
/** Money for a session. Each session has one line, so nothing is counted twice. */
export const addCost = (by: S.Person, id: string, amount: number, paper: boolean) => change(() => {
  const s = S.find(id)
  if (!S.may(by, 'money')) return NOT_FINANCE
  if (!s) return 'Choose the session.'
  if (S.desk.costs.some((c) => c.session === id)) return 'This session has a payment already.'
  if (!money(amount)) return 'Write the amount in birr.'
  S.desk.costs.push({ session: id, amount: Math.round(amount), paper, own: true }); S.log(by, 'Wrote down a payment', id)
})
export const spends = () => S.desk.spent ?? []
export const addSpend = (by: S.Person, line: string, what: string, amount: number, paper: boolean) => change(() => {
  const b = S.desk.budget.find((x) => x.id === line)
  if (!S.may(by, 'money')) return NOT_FINANCE
  if (!b || b.id === 'sessions') return 'Choose the budget line.'
  if (what.trim().length < 4) return 'Write what the money was for.'
  if (hasContact(what)) return NO_CONTACT
  if (!money(amount)) return 'Write the amount in birr.'
  b.other += Math.round(amount); (S.desk.spent ??= []).push({ id: 'P-' + ++S.desk.n, line, what: what.trim().slice(0, 120), amount: Math.round(amount), paper, at: t(), by: by.id }); S.log(by, `Wrote down a payment for ${b.name}`, '')
})
export const spendPaper = (by: S.Person, id: string) => change(() => { const x = spends().find((y) => y.id === id); if (!S.may(by, 'money') || !x) return NOT_FINANCE; x.paper = true; S.log(by, 'Received the receipts', '') })
/** A wrong line can be taken out until its receipts are here. The activity list keeps that it was there. */
export const dropPay = (by: S.Person, id: string) => change(() => {
  const x = spends().find((y) => y.id === id), c = S.desk.costs.find((y) => y.session === id && y.own)
  if (!S.may(by, 'money') || (!x && !c)) return NOT_FINANCE
  if ((x ?? c)!.paper) return 'The receipts are here, so this payment stays.'
  if (x) { S.desk.budget.find((b) => b.id === x.line)!.other -= x.amount; S.desk.spent = spends().filter((y) => y !== x) } else S.desk.costs = S.desk.costs.filter((y) => y !== c)
  S.log(by, `Removed a payment of ${birr((x ?? c)!.amount)} birr`, '')
})
export const addLine = (by: S.Person, name: string, plan: number) => change(() => {
  const n = name.trim()
  if (!S.may(by, 'money')) return NOT_FINANCE
  if (n.length < 4) return 'Write a name.'
  if (S.desk.budget.some((b) => b.name.toLowerCase() === n.toLowerCase())) return 'This name is already in the list.'
  if (hasContact(n)) return NO_CONTACT
  if (!money(plan)) return 'Write the amount in birr.'
  S.desk.budget.push({ id: 'L-' + ++S.desk.n, name: n.slice(0, 60), plan: Math.round(plan), other: 0, why: '' }); S.log(by, `Added the budget line ${n}`, '')
})
export const explainBudget = (by: S.Person, id: string, why: string) => change(() => {
  const b = S.desk.budget.find((x) => x.id === id)
  if (!S.may(by, 'money') || !b) return 'Only the finance officer can explain the budget.'
  if (why.trim().length < 10) return 'Write a clear reason.'
  if (hasContact(why)) return NO_CONTACT
  b.why = why.trim(); S.log(by, `Explained the budget line ${b.name}`, '')
})

// ---- IT administrator
export const LATER = ['Who owns the data, in writing', 'Consent wording for participants', 'How long records are kept', 'Who has access, and who checks it', 'What happens in an incident', 'Company sign in, encryption on the server and tested backups', 'Approval for any exchange with another system']
export const setReady = (by: S.Person, item: string, owner: string) => change(() => {
  if (!S.may(by, 'people')) return 'Only the IT administrator can change this list.'
  if (owner) S.desk.ready[item] = { owner, at: t() }; else delete S.desk.ready[item]
  S.log(by, owner ? `Agreed: ${item} (${owner})` : `Opened again: ${item}`, '')
})
export const keepAccess = (by: S.Person, id: string) => change(() => { if (!S.may(by, 'people')) return 'Only the IT administrator can confirm access.'; S.desk.kept[id] = t(); S.log(by, `Confirmed that ${S.personName(id)} still needs access`, '') })
export const lastIn = (id: string) => S.allLog().filter((l) => l.by === id && l.text === 'Signed in').at(-1)?.at ?? null

// ---- before the report goes out, and what waits for the director
export interface Point { ok: boolean; text: string; who: string }
export function beforeSending(): Point[] {
  const open = S.db.sessions.filter((s) => !s.approvedAt).length, off = progress().filter((p) => p.off && !p.why), odd = S.desk.recounts.filter((r) => !inRange(r)).length, money = budget().filter((b) => b.off && !b.why)
  return [
    { ok: !open, text: open ? `${open} ${open === 1 ? 'session is' : 'sessions are'} not approved. The report will name them` : 'Every planned session is approved', who: S.ROLE.reviewer },
    { ok: !off.length, text: off.length ? `${off.length} ${off.length === 1 ? 'target is' : 'targets are'} more than ${LIMIT.off}% away with no reason written` : 'Every difference from a target is explained', who: S.ROLE.reviewer },
    { ok: S.desk.recounts.length > 0 && !odd, text: odd ? `${odd} recounted ${odd === 1 ? 'sheet does' : 'sheets do'} not match the record` : `${S.desk.recounts.length} attendance sheets were recounted and match`, who: S.ROLE.reviewer },
    { ok: !money.length, text: money.length ? `${money.length} budget ${money.length === 1 ? 'line needs' : 'lines need'} a reason` : 'The budget is explained', who: S.ROLE.finance },
  ]
}

// ---- agreed actions: what, who, by when. Any desk that checks something can write one, the owner closes it.
const badAction = (text: string, owner: string, due: Date) => text.trim().length < 8 ? 'Write what must be done.' : hasContact(text) ? NO_CONTACT : !S.everyone().some((p) => p.id === owner && p.active) ? 'Choose who will do it.' : isNaN(+due) || daysBetween(now(), due) < 0 ? 'Choose a day from today on.' : null
const pushAction = (by: S.Person, text: string, owner: string, due: Date, from: string) => {
  S.desk.actions.push({ id: 'A-' + ++S.desk.n, text: text.trim().slice(0, 200), owner, due: iso(due), by: by.id, at: t(), doneAt: null, from }); S.log(by, `Agreed an action with ${S.personName(owner)}`, '')
  if (owner !== by.id) S.notify(owner, 'Something was agreed with you', `${text.trim()}. Until ${S.short(due)}.`, '')
}
const PLANNERS: S.Role[] = ['coordinator', 'reviewer', 'director', 'exec']
export const canAgree = (p: S.Person) => p.active && PLANNERS.includes(p.role)
export const addAction = (by: S.Person, text: string, owner: string, due: Date) => change(() => { if (!canAgree(by)) return 'Your work does not include agreeing actions.'; const no = badAction(text, owner, due); if (no) return no; pushAction(by, text, owner, due, '') })
export const closeAction = (by: S.Person, id: string) => change(() => {
  const a = S.desk.actions.find((x) => x.id === id)
  if (!a || a.doneAt || a.owner !== by.id) return 'Only the person who agreed to it can close it.'
  a.doneAt = t(); S.log(by, 'Finished an agreed action', ''); if (a.by !== by.id) S.notify(a.by, 'An action is finished', a.text, '')
})
export const actionLate = (a: { due: string; doneAt: string | null }) => !a.doneAt && daysBetween(when(a.due), now()) > 0

// ---- places: may a mobilizer travel there
export const siteOf = (woreda: string, site: number | null) => S.desk.sites.find((x) => x.woreda === woreda && x.site === site)
export const siteOld = (x: { at: string }) => daysBetween(when(x.at), now()) > LIMIT.site
export const setSite = (by: S.Person, woreda: string, site: number, state: Gate, note: string) => change(() => {
  if (!S.may(by, 'plan')) return 'Only the project coordinator can change this.'
  if (!(Number.isInteger(site) && site >= 1 && site <= 99)) return 'Write the site as a number.'
  if (state !== 'open' && note.trim().length < 5) return 'Write what the mobilizer must know.'
  if (hasContact(note)) return NO_CONTACT
  const old = siteOf(woreda, site), moved = old?.state !== state || old?.note !== note.trim(), x = { id: `${woreda} ${site}`, woreda, site, state, note: note.trim().slice(0, 200), at: t(), by: by.id }
  if (old) Object.assign(old, x); else S.desk.sites.push(x)
  S.log(by, `Checked ${woreda}, site ${site}`, '')
  if (moved) S.db.people.filter((p) => p.role === 'officer' && p.active && myWoreda(p) === woreda).forEach((p) => S.notify(p.id, state === 'closed' ? 'Do not travel there now' : 'News about a place', `${woreda}, site ${site}. ${x.note}`.trim(), ''))
})

// ---- before a visit, counting by touch, own notes
export const PREP = ['The place is open and people know the day', 'Attendance sheet and pen are packed', 'I know how to open the talk and ask if people agree to be counted', 'I know who to call when somebody tells about harm', 'I bring the answers they are waiting for']
export const tick = (by: S.Person, key: string, item: string) => change(() => { if (!S.may(by, 'record')) return 'This list belongs to the community mobilizer.'; const l = S.desk.prep[key] ?? []; S.desk.prep[key] = l.includes(item) ? l.filter((x) => x !== item) : [...l, item] })
export const noTally: Tally = { session: '', women: 0, girls: 0, men: 0, boys: 0 }
export const tallyOf = (p: S.Person) => S.desk.tally[p.id] ?? noTally
export const tallySum = (x: Tally) => x.women + x.girls + x.men + x.boys
export const count = (by: S.Person, k: 'women' | 'girls' | 'men' | 'boys', n: number) => change(() => { if (!S.may(by, 'record')) return 'Only a community mobilizer counts people.'; const x = { ...tallyOf(by) }; x[k] = Math.max(0, Math.min(2000, x[k] + n)); S.desk.tally[by.id] = x })
export const clearTally = (by: S.Person, session = '') => change(() => { S.desk.tally[by.id] = { ...noTally, session } })
export const tallyFor = (by: S.Person, session: string) => change(() => { S.desk.tally[by.id] = { ...tallyOf(by), session } })
export const notesOf = (p: S.Person) => S.desk.notes[p.id] ?? []
export const addNote = (by: S.Person, text: string) => change(() => { if (text.trim().length < 2) return 'Write something first.'; if (hasContact(text)) return NO_CONTACT; S.desk.notes[by.id] = [...notesOf(by), { text: text.trim().slice(0, 140), done: false }] })
export const tickNote = (by: S.Person, i: number) => change(() => { const l = notesOf(by).map((n, k) => (k === i ? { ...n, done: !n.done } : n)); S.desk.notes[by.id] = l })
export const clearNotes = (by: S.Person) => change(() => { S.desk.notes[by.id] = notesOf(by).filter((n) => !n.done) })

// ---- quality of the numbers, for each woreda
export function quality(w: string) {
  const l = S.db.sessions.filter((s) => s.woreda === w), due = l.filter((s) => s.record || daysBetween(when(s.due), now()) > 0), sent = l.filter((s) => s.record), held = sent.filter((s) => s.record!.held), re = S.desk.recounts.filter((r) => S.find(r.session)?.woreda === w)
  return { due: due.length, sent: sent.length, held: held.length, recounts: re.length, onTime: due.filter((s) => s.firstSaved && daysBetween(when(s.firstSaved), when(s.due)) >= 0).length, back: sent.filter((s) => s.story.some((x) => x.kind === 'question')).length, split: held.filter((s) => s.record!.women != null).length, match: re.filter((r) => r.found === r.reported).length }
}
// ---- money: where the line ends when spending goes on like this, and what is left for the days that remain
export const daysOver = () => Math.max(0, daysBetween(now(), when(S.db.to)))
export const forecast = (b: { spent: number; plan: number }) => { const g = timeGone() / 100, end = g ? b.spent / g : b.spent; return { left: b.plan - b.spent, end, over: end - b.plan } }
export const costAge = (id: string) => daysBetween(when(S.find(id)!.day), now())
export const costBy = () => S.INDICATORS.map((i) => { const l = S.desk.costs.filter((c) => { const s = S.find(c.session); return s?.indicator === i.id && s.approvedAt && s.record!.held }), sum = l.reduce((n, c) => n + c.amount, 0), people = l.reduce((n, c) => n + S.find(c.session)!.record!.total, 0); return { id: i.id, n: l.length, sum, people, each: people ? sum / people : 0, session: l.length ? sum / l.length : 0 } })

// ---- ask the person who holds something back
export const nudge = (by: S.Person, role: S.Role, what: string) => change(() => { if (!['reporting', 'director', 'exec'].includes(by.role)) return 'Your work does not include this.'; const to = S.everyone().filter((p) => p.role === role && p.active); if (!to.length) return 'Nobody has this work now.'; to.forEach((p) => S.notify(p.id, 'The report waits for this', what, '')); S.log(by, `Asked the ${S.ROLE[role]} about the report`, '') })

// ---- languages: words a native speaker has written
export const setWord = (by: S.Person, en: string, word: string) => change(() => { if (!S.may(by, 'people')) return 'Only the IT administrator can change this list.'; if (word.trim()) S.desk.words[en] = word.trim().slice(0, 120); else delete S.desk.words[en] })

// ---- what each person must do, the most urgent first. The first page of every desk is made of this list.
export type When = 'late' | 'today' | 'soon'
export interface Task { title: string; why: string; when: When; page: string; id?: string; link: string }
const one = (n: number, a: string, b: string) => (n === 1 ? a : b.replace('{0}', String(n)))
const what = (s: S.Session) => `${S.titleOf(s)}, ${S.placeOf(s)}`
export function tasksOf(p: S.Person): Task[] {
  const out: Task[] = [], add = (when: When, title: string, why: string, page: string, link: string, id?: string) => out.push({ title, why, when, page, id, link }), all = S.db.sessions, st = S.statusOf, r = S.report()
  for (const a of S.desk.actions.filter((x) => x.owner === p.id && !x.doneAt)) add(actionLate(a) ? 'late' : 'soon', a.text, `Agreed with ${S.personName(a.by)}, until ${S.short(a.due)}`, 'actions', 'Open it')
  for (const x of W.tasksFor(p)) {
    const held = W.mineNow(p, x.id)!, more = `${W.kindOf(x.region, x.kind).name === 'Something else' ? '' : W.kindOf(x.region, x.kind).name + '. '}`
    if (x.who === p.id && ['todo', 'doing'].includes(held.state)) add(W.whenOf(x), x.text, `${more}From ${x.by === p.id ? 'you' : S.personName(x.by)}, until ${S.short(x.due)}${x.urgent ? '. Urgent' : ''}`, 'tasks', 'Open the task', x.id)
    else if (x.who === p.id && held.state === 'stuck') add('soon', x.text, 'You asked for help. Go on when you can.', 'tasks', 'Open the task', x.id)
    else if (x.by === p.id && x.who !== p.id && held.state === 'stuck') add('today', `${S.personName(x.who)} needs help`, x.story.filter((l) => l.kind === 'stuck').at(-1)?.text ?? x.text, 'tasks', 'Help now', x.id)
    else if (x.by === p.id && x.who !== p.id && held.state === 'done') add('today', `Check the work of ${S.personName(x.who)}`, x.text, 'tasks', 'Check it', x.id)
  }
  if (['area', 'manager'].includes(p.role)) { const l = W.tasksFor(p).filter((x) => x.who !== p.id && x.by !== p.id && (x.state === 'stuck' || W.isLate(x))); if (l.length) add('today', one(l.length, '1 task of your teams is late or needs help', '{0} tasks of your teams are late or need help'), l[0].text, 'tasks', 'Look at it', l[0].id) }
  if (p.role === 'officer') {
    const w = myWoreda(p), mine = all.filter((s) => s.officer === p.id && !S.db.phone[s.id])
    for (const s of mine.filter((x) => st(x) === 'missing')) add('late', 'Send the numbers of your session', `${what(s)}. It was due ${S.short(s.due)}`, 'my', 'Write the numbers', s.id)
    for (const s of mine.filter((x) => st(x) === 'returned')) add('today', 'Answer a question about your numbers', what(s), 'my', 'Read the question', s.id)
    const tell = S.desk.voices.filter((v) => v.by === p.id && voiceState(v) === 'tell'); if (tell.length) add('today', one(tell.length, 'Bring 1 answer back to the people', 'Bring {0} answers back to the people'), `They asked: ${tell[0].text}`, 'voices', 'Read the answer', tell[0].id)
    for (const g of S.desk.groups.filter((x) => x.woreda === w).sort((a, b) => ((a.next ?? '9') < (b.next ?? '9') ? -1 : 1))) { const n = g.next ? daysBetween(now(), when(g.next)) : null; if (n !== null && n >= 0 && n <= 3) add(n === 0 ? 'today' : 'soon', `Get ready to meet: ${g.name}`, `${w}, on ${S.short(g.next!)}`, 'groups', 'Get ready', g.id); else if (groupLate(g) && !(n !== null && n >= 0)) add('soon', `Plan a visit: ${g.name}`, `Not met in the last ${LIMIT.group} days`, 'groups', 'Open the group', g.id) }
    if (!S.desk.months[p.id]) add('soon', 'Send your activity report', 'The numbers are already filled in', 'month', 'Write two sentences')
  }
  if (p.role === 'coordinator') {
    for (const v of [...S.desk.voices].filter((x) => !x.answeredAt).sort((a, b) => (a.at < b.at ? -1 : 1))) add(voiceState(v) === 'late' ? 'late' : v.soon ? 'today' : 'soon', `Answer the people in ${v.woreda}`, v.text, 'voices', 'Read and answer', v.id)
    for (const s of all.filter((x) => st(x) === 'missing')) add('late', `Ask ${S.personName(s.officer)} for the missing numbers`, `${what(s)}. It was due ${S.short(s.due)}`, 'field', 'Open the session', s.id)
    const m = S.db.people.filter((x) => x.role === 'officer' && x.active && !S.desk.months[x.id]); if (m.length) add('soon', one(m.length, '1 activity report is not here yet', '{0} activity reports are not here yet'), m.map((x) => x.name.replace(/\.$/, '')).join(', '), 'team', 'See the team')
    const old = S.desk.sites.filter(siteOld); if (old.length) add('soon', 'Check if a place is still open', old.map((x) => `${x.woreda}, site ${x.site}`).join('. '), 'places', 'Check the places')
  }
  if (p.role === 'reviewer') {
    for (const s of all.filter((x) => st(x) === 'review').sort((a, b) => (a.receivedAt! < b.receivedAt! ? -1 : 1))) { const u = S.usual(s), odd = s.record!.held && u.length > 1 && S.isOdd(s.record!.total, u), n = daysBetween(when(s.receivedAt!), now()); add(n >= 2 ? 'late' : 'today', odd ? `${s.record!.total} people looks unusual, check it` : `Check the number, ${s.record!.total} people`, what(s), 'review', 'Check it', s.id) }
    const off = progress().filter((x) => x.off && !x.why); if (off.length) add('today', one(off.length, '1 target needs a reason', '{0} targets need a reason'), 'The partner will ask why', 'targets', 'Write the reason')
    if (nextSheet()) add('soon', 'Compare the next paper sheet', what(nextSheet()!), 'recount', 'Count the sheet')
  }
  if (p.role === 'finance') {
    for (const b of budget().filter((x) => x.off && !x.why)) add('today', `Write why ${b.name} is off the plan`, `${Math.round(b.pct)}% is spent, ${Math.round(timeGone())}% of the time has passed`, 'money', 'Write the reason', b.id)
    for (const c of S.desk.costs.filter((x) => !x.paper)) { const s = S.find(c.session)!; add(costAge(c.session) > 7 ? 'late' : 'soon', `Receipts are missing, ${birr(c.amount)} birr`, `${what(s)}, with ${S.personName(s.officer)}`, 'costs', 'Open the payment', c.session) }
  }
  if (p.role === 'reporting') {
    const n = S.daysLeft(), hurry: When = n < 0 ? 'late' : n <= 10 ? 'today' : 'soon'
    if (!r) add(hurry, 'Make the first draft of the report', `The partner expects it on ${S.short(S.partner().deadline)}`, 'report', 'Make the draft')
    else if (S.stale() && r.status !== 'sent') add('today', 'Make a new draft, the numbers changed', `Version ${r.version} is out of date`, 'report', 'Open the report')
    else if (r.status === 'returned') add('today', 'The director sent the report back', r.comment, 'report', 'Read why')
    else if (r.status === 'draft') add(hurry, 'Finish the report and send it to the director', `The partner expects it on ${S.short(S.partner().deadline)}`, 'report', 'Open the report')
    else if (r.status === 'approved') add('today', 'Share the report with the partner', `Version ${r.version} is approved`, 'report', 'Open the report')
    const hold = beforeSending().filter((x) => !x.ok); if (hold.length && r?.status !== 'shared') add('soon', one(hold.length, '1 thing is missing for a full report', '{0} things are missing for a full report'), hold[0].text, 'missing', 'See who has it')
  }
  if (p.role === 'director' || p.role === 'exec') {
    for (const a of openAsks()) add('today', `Decide about access: ${a.name}`, S.ROLE[a.role], 'asks', 'Read and decide')
    if (r?.status === 'sent') add('today', `Sign report version ${r.version}`, `Sent by ${S.personName(r.madeBy)}`, 'report', 'Read and decide')
    const late = S.desk.voices.filter((v) => voiceState(v) === 'late'); if (late.length) add('late', one(late.length, '1 community question waits too long', '{0} community questions wait too long'), late[0].text, 'voices', 'See the questions', late[0].id)
    const miss = all.filter((s) => st(s) === 'missing'); if (miss.length) add('today', one(miss.length, '1 session has no numbers', '{0} sessions have no numbers'), `${what(miss[0])}, with ${S.personName(miss[0].officer)}`, 'talk', 'Ask about it', miss[0].id)
    const act = S.desk.actions.filter(actionLate); if (act.length) add('soon', one(act.length, '1 agreed action is late', '{0} agreed actions are late'), act[0].text, 'actions', 'See the actions')
    const off = progress().filter((x) => x.off); if (off.length) add('soon', one(off.length, '1 target is not close to the plan', '{0} targets are not close to the plan'), off.map((x) => `${S.INDICATORS.find((i) => i.id === x.id)!.session} ${Math.round(x.pct!)}%`).join(', '), 'targets', 'See the targets')
    const money = budget().filter((b) => b.off); if (money.length) add('soon', one(money.length, '1 budget line is off the plan', '{0} budget lines are off the plan'), money.map((b) => `${b.name} ${Math.round(b.pct)}%${b.why ? `: ${b.why}` : ''}`).join(', '), 'money', 'See the budget')
  }
  if (p.role === 'admin') {
    for (const i of S.desk.org.incidents.filter((x) => !x.closedAt)) add(mustTell(i) ? 'late' : 'today', mustTell(i) ? 'Tell the authority about an incident' : 'Close an incident', i.what, 'security', 'Open it')
    const open = LATER.filter((x) => !S.desk.ready[x]); if (open.length) add('today', one(open.length, '1 thing to agree before real use', '{0} things to agree before real use'), open[0], 'safe', 'Open the list')
    const ask = S.everyone().filter((x) => x.active && x.id !== p.id && !S.desk.kept[x.id]).length; if (ask) add('soon', one(ask, 'Check if 1 person still needs access', 'Check if {0} people still need access'), 'Do this once in every period', 'people', 'Open the people')
  }
  const rank = { late: 0, today: 1, soon: 2 }; return out.map((x, i) => [x, i] as const).sort(([a, i], [b, j]) => rank[a.when] - rank[b.when] || i - j).map(([x]) => x)
}
