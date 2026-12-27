// The rules behind the tools of each desk. Same habit as store.ts: a rule answers with the reason when it says no.
import * as S from './store'
import type { Kind } from './desk'

const { change, iso, now, when, daysBetween, hasContact, NO_CONTACT } = S
const t = () => iso(now())
/** Sample limits, each one is set by the donor agreement or the team before real use. */
export const LIMIT = { answer: 5, group: 30, off: 10, low: 90, high: 110 }

// ---- community mobilizer
export const myWoreda = (p: S.Person) => S.db.sessions.find((s) => s.officer === p.id)?.woreda ?? S.WOREDAS[0]
export const groupLate = (g: { last: string | null }) => !g.last || daysBetween(when(g.last), now()) > LIMIT.group
export const meet = (by: S.Person, id: string, next: string) => change(() => {
  const g = S.desk.groups.find((x) => x.id === id)
  if (!S.may(by, 'voice') || !g || g.woreda !== myWoreda(by)) return 'This group belongs to another woreda.'
  if (next && !(daysBetween(now(), S.fromDay(next)) > 0)) return 'The next meeting must be after today.'
  g.last = t(); g.next = next ? iso(S.fromDay(next)) : null; S.log(by, `Met the group ${g.name}, ${g.woreda}`, '')
})
export const addVoice = (by: S.Person, kind: Kind, way: string, text: string, harm: boolean | null) => change(() => {
  if (!S.may(by, 'voice')) return 'Only a community mobilizer can write feedback.'
  if (harm === null) return 'Answer the safety question first.'
  if (harm) return 'Do not write this here. Tell the safeguarding focal person.'
  if (text.trim().length < 8) return 'Write what the community said.'
  if (hasContact(text)) return NO_CONTACT
  S.desk.voices.push({ id: 'V-' + ++S.desk.n, woreda: myWoreda(by), by: by.id, kind, way, text: text.trim().slice(0, 300), at: t(), answer: '', answeredAt: null, toldAt: null })
  S.notifyRole('coordinator', 'Feedback from the community', `${myWoreda(by)}: ${text.trim().slice(0, 90)}`, ''); S.log(by, 'Wrote down community feedback', '')
})
export const answerVoice = (by: S.Person, id: string, text: string) => change(() => {
  const v = S.desk.voices.find((x) => x.id === id)
  if (!S.may(by, 'answer') || !v) return 'Only the project coordinator can answer.'
  if (v.answeredAt) return 'This is already answered.'
  if (text.trim().length < 8) return 'Write an answer the mobilizer can read out.'
  if (hasContact(text)) return NO_CONTACT
  v.answer = text.trim().slice(0, 300); v.answeredAt = t(); S.notify(v.by, 'Answer for the community', v.answer, ''); S.log(by, 'Answered community feedback', '')
})
export const tellVoice = (by: S.Person, id: string) => change(() => {
  const v = S.desk.voices.find((x) => x.id === id)
  if (!v || v.by !== by.id || !v.answeredAt || v.toldAt) return 'There is no answer to pass on.'
  v.toldAt = t(); S.log(by, 'Told the community the answer', '')
})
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
export interface Matter { title: string; text: string; page: string; id?: string; link: string; hot: boolean }
export function matters(): Matter[] {
  const r = S.report(), late = S.desk.voices.filter((v) => voiceState(v) === 'late'), miss = S.db.sessions.filter((s) => S.statusOf(s) === 'missing'), off = progress().filter((p) => p.off), money = budget().filter((b) => b.off), out: Matter[] = []
  if (r?.status === 'sent') out.push({ title: `Sign report version ${r.version}`, text: `Sent by ${S.personName(r.madeBy)}. The partner expects it on ${S.long(S.partner().deadline)}.`, page: 'report', link: 'Read and decide', hot: true })
  if (late.length) out.push({ title: `${late.length} ${late.length === 1 ? 'community message has' : 'community messages have'} waited too long`, text: `${late[0].woreda}: ${late[0].text}`, page: 'voices', link: 'See the message', hot: true })
  if (miss.length) out.push({ title: `${miss.length} ${miss.length === 1 ? 'session has' : 'sessions have'} no update`, text: miss.map((s) => `${S.titleOf(s)}, ${S.placeOf(s)}, with ${S.personName(s.officer).replace(/\.$/, '')}`).join('. ') + '.', page: 'talk', id: miss[0].id, link: 'Ask about it', hot: true })
  if (off.length) out.push({ title: `${off.length} ${off.length === 1 ? 'target is' : 'targets are'} more than ${LIMIT.off}% away`, text: off.map((p) => `${S.INDICATORS.find((i) => i.id === p.id)!.session} ${Math.round(p.pct!)}%`).join(', ') + '.', page: 'targets', link: 'See the targets', hot: false })
  if (money.length) out.push({ title: `${money.length} budget ${money.length === 1 ? 'line is' : 'lines are'} off the plan`, text: money.map((b) => `${b.name} ${Math.round(b.pct)}% spent${b.why ? `: ${b.why}` : ', no reason written yet'}`).join('. ') + '.', page: 'money', link: 'See the budget', hot: false })
  return out
}
