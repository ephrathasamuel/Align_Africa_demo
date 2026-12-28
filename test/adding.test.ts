import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as S from '../src/store'
import * as T from '../src/tools'
import * as W from '../src/work'

let at: Date
const who = (id: string) => S.everyone().find((p) => p.id === id)!, on = (n: number) => S.addDays(S.now(), n), signal = (x: boolean) => vi.stubGlobal('navigator', { onLine: x })
beforeEach(() => { at = new Date(2026, 11, 28, 12); signal(true); S.start(() => new Date(at)); S.reset() })
afterEach(() => vi.unstubAllGlobals())
const last = () => W.w().tasks.at(-1)!, did = (more = {}, d = {}) => ({ text: 'Talked with mothers at the market', kind: 'health', who: 'ajulu', due: on(-1), did: { people: 24, district: '', ...d }, ...more })

test('finished work waits for the lead and never checks itself', () => {
  const a = who('ajulu'), n = W.stateOf('Gambella').people
  expect(W.give(a, did())).toBeNull(); expect(last()).toMatchObject({ state: 'done', people: 24, region: 'Gambella', district: 'Sample district 1', did: true })
  expect(W.stateOf('Gambella').people).toBe(n); expect(W.act(a, last().id, 'good')).toMatch(/Somebody else/); expect(W.act(who('nyakim'), last().id, 'good')).toBeNull(); expect(W.stateOf('Gambella').people).toBe(n + 24)
  for (const bad of [did({ due: on(1) }), did({ due: on(-61) }), did({}, { people: null }), did({}, { people: 0 }), did({ kind: 'stock' }), did({ who: 'gatluak' }), did({ text: 'Call 0900 000 000' }), did({}, { district: 'Nowhere' })]) expect(W.give(a, bad)).toBeTruthy()
  expect(W.give(who('hawa'), did({ who: 'hawa' }))).toBeTruthy(); expect(W.give(who('meron'), did({ who: 'meron' }))).toBeTruthy()
})
test('finished work sent back gets a new day, and without a signal it waits', () => {
  expect(W.give(who('ajulu'), did())).toBeNull(); const id = last().id; expect(W.act(who('nyakim'), id, 'back', 'Which market was it?')).toBeNull(); expect(W.isLate(last())).toBe(false)
  signal(false); const n = W.w().tasks.length; expect(W.give(who('ajulu'), did({ text: 'Second talk at the market' }))).toBeNull(); expect(W.w().tasks).toHaveLength(n); signal(true); W.sendHeld(); expect(last()).toMatchObject({ text: 'Second talk at the market', state: 'done' })
})
test('the lead of a region adds a district and a kind of work, nobody else', () => {
  const o = who('obang'); expect(W.addDistrict(o, 'Gambella', 'Itang')).toBeNull(); expect(W.regionOf('Gambella')!.districts).toContain('Itang'); expect(W.regionOf('Harari')!.districts).not.toContain('Itang')
  expect(W.addDistrict(o, 'Gambella', 'itang')).toMatch(/already/); expect(W.addDistrict(o, 'Harari', 'Itang')).toMatch(/lead/); expect(W.addDistrict(who('ajulu'), 'Gambella', 'Other')).toMatch(/lead/); expect(W.addDistrict(who('meron'), 'Harari', 'Itang')).toBeNull()
  expect(W.addKind(o, 'Gambella', 'Garden visit', true, [' '])).toMatch(/step/); expect(W.addKind(o, 'Gambella', 'Garden visit', true, ['Meet the group'])).toBeNull()
  const kind = W.regionOf('Gambella')!.kinds.at(-1)!; expect(W.give(who('ajulu'), did({ kind: kind.id }))).toBeNull(); expect(last().kind).toBe(kind.id)
})
test('payments change the budget, and a wrong one can be taken out until its receipts are here', () => {
  const f = who('selam'), spent = (id: string) => T.budget().find((b) => b.id === id)!.spent, was = spent('travel'), all = spent('sessions')
  expect(T.addSpend(f, 'travel', 'Fuel for Dubti', 1500, false)).toBeNull(); expect(spent('travel')).toBe(was + 1500); expect(T.dropPay(f, T.spends()[0].id)).toBeNull(); expect(spent('travel')).toBe(was)
  expect(T.addSpend(f, 'travel', 'Fuel for Dubti', 1500, true)).toBeNull(); expect(T.dropPay(f, T.spends()[0].id)).toMatch(/stays/)
  for (const bad of [T.addSpend(f, 'travel', 'Fuel', NaN, false), T.addSpend(f, 'sessions', 'Fuel for it', 5, false), T.addSpend(who('sara'), 'travel', 'Fuel for it', 5, false), T.addCost(f, 'S-01', 100, false)]) expect(bad).toBeTruthy()
  expect(S.plan(who('mahlet'), { indicator: '1.1', woreda: 'Dubti', site: 1, officer: 'hawa', day: on(1), due: on(3) })).toBeNull(); const s = S.db.sessions.at(-1)!; expect(T.addCost(f, s.id, 8000, false)).toBeNull(); expect(spent('sessions')).toBe(all + 8000); expect(T.addCost(f, s.id, 8000, false)).toMatch(/already/)
  expect(T.addLine(f, 'Training of staff', 30000)).toBeNull(); expect(T.addLine(f, 'training of staff', 30000)).toMatch(/already/); expect(T.budget().at(-1)).toMatchObject({ spent: 0, plan: 30000 })
})
test('groups, answers and partners', () => {
  expect(T.addGroup(who('hawa'), 'Women farmers', '')).toBeNull(); expect(S.desk.groups.at(-1)).toMatchObject({ woreda: 'Dubti', last: null }); expect(T.addGroup(who('hawa'), 'women farmers', '')).toMatch(/already/); expect(T.addGroup(who('sara'), 'Women farmers', '')).toBeTruthy()
  expect(T.addAnswer(who('mahlet'), 'Time and place', 'When do you come again?', 'We come again next month.')).toBeNull(); expect(S.desk.book.at(-1)!.first).toMatch(/not checked/); expect(T.addAnswer(who('hawa'), 'Health', 'When do you come?', 'We come again next month.')).toBeTruthy()
  const p = { name: 'Partner D', contact: 'Grants officer', agreement: '', ends: on(300), deadline: on(40), rhythm: 'Every quarter' }, first = S.partner().id
  expect(S.addPartner(who('sara'), p)).toBeNull(); expect(S.partner().id).toBe(first); expect(Object.values(S.db.partners.at(-1)!).every((v) => typeof v === 'string' && v)).toBe(true); expect(S.addPartner(who('sara'), p)).toMatch(/already/); expect(S.addPartner(who('sara'), { ...p, name: 'Partner E', ends: on(10) })).toMatch(/agreement ends/); expect(S.addPartner(who('hawa'), { ...p, name: 'Partner F' })).toBeTruthy()
})
