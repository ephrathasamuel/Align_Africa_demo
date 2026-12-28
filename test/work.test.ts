import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as S from '../src/store'
import * as W from '../src/work'
import * as O from '../src/org'
import * as T from '../src/tools'
let at = new Date(2026, 11, 28, 12); const who = (id: string) => S.everyone().find((p) => p.id === id)!, inDays = (n: number) => S.addDays(at, n), signal = (on: boolean) => vi.stubGlobal('navigator', { onLine: on })
beforeEach(() => { at = new Date(2026, 11, 28, 12); signal(true); S.start(() => new Date(at)); S.reset() })
afterEach(() => vi.unstubAllGlobals())
const last = () => W.w().tasks.at(-1)!, job = (more = {}) => ({ text: 'Check the road to the school', kind: 'other', who: 'almaz', due: inDays(3), ...more })

test('every person has a lead, a real region and a district of that region', () => {
  const ids = S.everyone().map((p) => p.id); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThan(30)
  for (const p of S.everyone()) { const a = W.scopeOf(p); if (a.region) expect(W.regionOf(a.region)!.districts.concat('')).toContain(a.district); if (!['exec', 'board'].includes(p.role)) { expect(W.bossOf(p), p.id).toBeTruthy(); expect(W.under(who('meron'), p), p.id).toBe(true) } }
  for (const r of W.REGIONS) expect(W.leadOf(r.id), r.id).toBeTruthy()
})
test('the sample tasks obey the rules of the app', () => {
  for (const x of W.w().tasks) { const a = W.scopeOf(who(x.who)); expect(W.mayGive(who(x.by), who(x.who)), x.id).toBe(true); if (a.region) expect(x.region).toBe(a.region); if (a.district) expect(x.district).toBe(a.district); expect(x.region === '' || W.kindOf(x.region, x.kind).id === x.kind).toBe(true); if (['done', 'closed'].includes(x.state)) { expect(x.steps.every((s) => s.done)).toBe(true); expect(W.kindOf(x.region, x.kind).counts).toBe(x.people !== null) } }
})
test('a region sees its own work and nothing of the others', () => {
  const o = who('obang'), l = W.tasksFor(o); expect(l.length).toBeGreaterThan(2); expect(l.every((x) => x.region === 'Gambella')).toBe(true); expect(W.staffFor(o).every((p) => W.scopeOf(p).region === 'Gambella')).toBe(true); expect(S.rooms(o)).toEqual(['team', 'r:Gambella'])
  expect(W.tasksFor(who('ajulu')).every((x) => x.who === 'ajulu')).toBe(true); expect(W.sees(who('hawa'), 'Afar', 'Afambo')).toBe(false); expect(W.sees(who('mahlet'), 'Harari')).toBe(false); expect(W.tasksFor(who('meron'))).toHaveLength(W.w().tasks.length)
  expect(W.act(o, W.w().tasks.find((x) => x.region === 'Harari')!.id, 'stopped', 'Not needed any more')).toMatch(/not here/)
})
test('work goes down the line only', () => {
  expect(W.give(who('getachew'), job())).toBeNull(); expect(last()).toMatchObject({ region: 'Amhara', district: 'Sample district 1', state: 'todo' }); expect(S.noticesOf(who('almaz'))[0].title).toBe('New task for you')
  for (const [by, to] of [['almaz', 'getachew'], ['obang', 'almaz'], ['almaz', 'dereje'], ['selamawit', 'almaz'], ['meron', 'selamawit'], ['liya', 'almaz']]) expect(W.give(who(by), job({ who: to })), by + to).toMatch(/your own team/)
  expect(W.give(who('almaz'), job())).toBeNull(); expect(W.give(who('meron'), job(), ['mahlet', 'obang', 'ramla'])).toBeNull(); expect(W.w().tasks.slice(-3).map((x) => x.region)).toEqual(['Afar', 'Gambella', 'Harari'])
  expect(W.give(who('meron'), job({ due: inDays(-1) }))).toMatch(/today on/); expect(W.give(who('meron'), job({ text: 'Call 0900 000 000 today' }))).toBe(S.NO_CONTACT); expect(W.give(who('meron'), job({ steps: ['Call 0900 000 000'] }))).toBe(S.NO_CONTACT)
})
test('from given to finished: steps, people, a second person', () => {
  W.give(who('getachew'), job({ kind: 'school', steps: ['Go there', 'Meet them'] })); const id = last().id, a = who('almaz'), g = who('getachew')
  expect(W.act(a, id, 'done', '', 20)).toMatch(/every step/); W.act(a, id, 'tick', '', 0); expect(last().state).toBe('doing'); W.act(a, id, 'tick', '', 1); expect(W.act(a, id, 'done')).toMatch(/how many people/); expect(W.act(g, id, 'done', '', 20)).toMatch(/Only the person/); expect(W.act(a, id, 'done', '', 20)).toBeNull()
  expect(W.act(a, id, 'good')).toMatch(/Somebody else/); expect(W.act(who('dereje'), id, 'good')).toMatch(/not here/); expect(W.act(g, id, 'back', 'x')).toBeTruthy(); expect(W.act(g, id, 'back', 'The list is missing')).toBeNull(); expect(last().state).toBe('doing'); W.act(a, id, 'done', '', 21); const n = W.stateOf('Amhara').people; expect(W.act(g, id, 'good')).toBeNull(); expect(W.stateOf('Amhara').people).toBe(n + 21); expect(W.act(a, id, 'start')).toMatch(/already finished/)
})
test('a task that is stuck reaches the lead, who moves it inside the region', () => {
  const m = who('mahlet'), x = W.w().tasks.find((y) => y.who === 'musa')!; expect(T.tasksOf(m).some((t) => t.page === 'tasks' && t.id === x.id)).toBe(true); expect(W.moveTask(who('fatuma'), x.id, 'fatuma', inDays(2))).toBeTruthy(); expect(W.moveTask(who('meron'), x.id, 'almaz', inDays(2))).toMatch(/another region/); expect(W.moveTask(m, x.id, 'fatuma', inDays(2))).toBeNull(); expect(x.who === 'musa' || W.w().tasks.find((y) => y.id === x.id)!.who === 'fatuma').toBe(true); expect(W.w().tasks.find((y) => y.id === x.id)!.state).toBe('todo')
})
test('without a signal the work waits, then goes out in order, and a refusal is told', () => {
  const x = W.w().tasks.find((y) => y.who === 'zeineb')!, z = () => who('zeineb'), raw = () => W.w().tasks.find((y) => y.id === x.id)!; signal(false)
  for (const i of [0, 1, 2]) expect(W.act(z(), x.id, 'tick', '', i)).toBeNull(); expect(W.act(z(), x.id, 'done', 'The pump works')).toBeNull(); expect(W.act(z(), x.id, 'done')).toMatch(/waits for a check/)
  expect(raw().state).toBe('doing'); expect(raw().steps.some((s) => s.done)).toBe(false); expect(W.mineNow(z(), x.id)!.state).toBe('done'); expect(W.mineNow(who('taye'), x.id)!.state).toBe('doing'); expect(W.heldBy(z())).toHaveLength(4)
  W.give(who('taye'), job({ who: 'bashir' })); expect(last().text).not.toBe('Check the road to the school')
  signal(true); W.sendHeld(); expect(raw().state).toBe('done'); expect(last()).toMatchObject({ who: 'bashir', text: 'Check the road to the school' }); expect(W.w().out).toHaveLength(0)
  signal(false); W.give(who('taye'), job({ who: 'taye' })); signal(true); W.sendHeld(); const t = last().id; signal(false); W.act(who('taye'), t, 'start'); signal(true); W.act(who('amina'), t, 'stopped', 'Not needed any more'); W.sendHeld(); expect(S.noticesOf(who('taye')).some((n) => n.title === 'Something could not be sent')).toBe(true)
})
test('the executive director reads all, and changes other desks only after stepping in', () => {
  const m = () => who('meron'); expect(S.may(m(), 'signOff') && S.may(m(), 'grant')).toBe(true); expect(S.may(m(), 'review')).toBe(false); expect(W.stepIn(m(), 'ill')).toBeTruthy(); expect(W.stepIn(who('tesfaye'), 'The MERL officer is ill')).toBeTruthy(); expect(W.stepIn(m(), 'The MERL officer is ill')).toBeNull(); expect(S.may(m(), 'review')).toBe(true); expect(S.may(m(), 'record')).toBe(false); expect(S.allLog().at(-1)!.text).toMatch(/Stepped in/)
  expect(S.approve(m(), 'S-10')).toBeNull(); expect(S.db.people.find((p) => p.id === 'meron')).toMatchObject({ active: false, role: 'director' }); expect(S.db.people.every((p) => S.PHONE_ROLES.includes(p.role))).toBe(true); expect(S.everyone().filter((p) => p.id === 'meron')).toHaveLength(1); expect(who('meron').role).toBe('exec')
  S.makeDraft(m()); S.saveText(m(), 'A short summary for the partner.', 1); expect(S.sendReport(m())).toBeNull(); expect(S.decideReport(m(), true)).toMatch(/yourself/); expect(S.decideReport(who('tesfaye'), true)).toBeNull()
  at = new Date(+at + 61 * 6e4); expect(S.may(m(), 'review')).toBe(false)
})
test('a new regional job gets its region, and an older browser gets the new team', () => {
  O.setRule(who('nahom'), 'off', 60); expect(O.invite(who('nahom'), 'Lensa D.', 'worker', 'Mars')).toMatch(/region/); expect(O.invite(who('nahom'), 'Lensa D.', 'worker', 'Harari')).toBeNull(); const p = S.everyone().at(-1)!; expect(W.scopeOf(p).region).toBe('Harari'); expect(W.bossOf(p)!.id).toBe('ramla'); expect(S.db.people).toHaveLength(8)
  const old = JSON.parse(S.copyText()); delete old.desk.work; old.desk.staff = old.desk.staff.slice(0, 1); expect(S.restore(who('nahom'), JSON.stringify(old))).toBeNull(); expect(S.everyone().length).toBeGreaterThan(30); expect(W.w().tasks.length).toBeGreaterThan(10)
})
test('the executive page keeps its own order', () => { const m = who('meron'); expect(W.setLook(m, [], [])).toBeTruthy(); expect(W.setLook(m, ['money', 'decide'], ['Harari'])).toBeNull(); expect(W.lookOf(m)).toEqual({ show: ['money', 'decide'], regions: ['Harari'] }); expect(W.lookOf(who('tesfaye')).show).toHaveLength(W.BLOCKS.length) })
