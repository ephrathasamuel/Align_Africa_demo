import { beforeEach, expect, test } from 'vitest'
import * as S from '../src/store'
import { PLACES, ROAD_POINTS } from '../src/map'
const NOW = new Date(2026, 11, 26, 12), who = (id: string) => S.db.people.find((p) => p.id === id)!
const rec = (o: Partial<S.Rec> = {}): S.Rec => ({ held: true, date: S.iso(S.addDays(NOW, -4)), total: 33, women: 20, note: '', savedAt: S.iso(NOW), ...o })
beforeEach(() => { S.start(() => NOW); S.reset() })

test('sample data follows the proposal and the words on the front page', () => {
  expect([S.db.sessions.length, S.countOf('approved'), S.countOf('review'), S.countOf('missing')]).toEqual([12, 9, 2, 1])
  expect(S.liveLines().map((l) => [l.people, l.women])).toEqual([[132, 79], [126, 74], [40, 15]])
  expect(S.sum(S.liveLines(), 'people')).toBe(298); expect(S.sum(S.liveLines(), 'women')).toBe(168)
  expect(S.usual(S.find('S-11')!)).toEqual([39, 42, 45]); expect(S.find('S-01')!.record).toMatchObject({ total: 34, women: 21 })
  for (const s of S.db.sessions) if (s.record) expect(S.checkRecord({ ...s, returned: false }, s.record, '')).toBeNull()
  for (const p of S.db.people.filter((x) => x.role === 'officer')) expect(new Set(S.db.sessions.filter((s) => s.officer === p.id).map((s) => s.woreda)).size).toBe(1)
})
test('one update from no signal to a shared report', () => {
  const [hawa, dawit, sara, tes] = ['hawa', 'dawit', 'sara', 'tesfaye'].map(who)
  expect(S.save(hawa, 'S-12', rec({ total: 330 }), '', false)).toBeNull(); expect(S.statusOf(S.find('S-12')!)).toBe('missing')
  S.flush(who('hawa')); expect(S.statusOf(S.find('S-12')!)).toBe('review'); expect(S.checks(S.find('S-12')!).some(([ok]) => !ok)).toBe(true)
  expect(S.ask(dawit, 'S-12', 'Is 330 right? Check it.')).toBeNull(); expect(S.save(hawa, 'S-12', rec())).toMatch(/answer/)
  expect(S.save(hawa, 'S-12', rec(), 'It was 33.')).toBeNull(); expect(S.approve(dawit, 'S-12')).toBeNull(); expect(S.approve(dawit, 'S-12')).toBeTruthy()
  expect(S.makeDraft(sara)).toBeNull(); expect(S.sendReport(sara)).toMatch(/summary/); expect(S.saveText(sara, 'Ten sessions took place.', 3)).toBeNull(); expect(S.sendReport(sara)).toBeNull()
  expect(S.markShared(sara)).toBeTruthy(); expect(S.approve(dawit, 'S-10')).toBeNull(); expect(S.decideReport(tes, true)).toMatch(/changed/)
  expect(S.decideReport(tes, false, 'Make a new draft')).toBeNull(); expect(S.makeDraft(sara)).toBeNull(); expect(S.sendReport(sara)).toBeNull(); expect(S.decideReport(tes, true)).toBeNull(); expect(S.markShared(sara)).toBeNull()
})
test('each role is stopped outside its own work', () => {
  const h = who('hawa'), a = who('nahom')
  expect(S.approve(h, 'S-10')).toBeTruthy(); expect(S.ask(a, 'S-10', 'A long question')).toBeTruthy(); expect(S.makeDraft(who('dawit'))).toBeTruthy(); expect(S.decideReport(who('sara'), true)).toBeTruthy()
  expect(S.save(who('ali'), 'S-12', rec())).toBeTruthy(); expect(S.setActive(who('tesfaye'), 'ali', false)).toBeTruthy(); expect(S.setActive(a, 'nahom', false)).toBeTruthy(); expect(S.savePartner(h, 'a', 'X', NOW)).toBeTruthy()
})
test('wrong numbers and contact details are stopped', () => {
  const s = S.find('S-12')!, c = (o: Partial<S.Rec>) => S.checkRecord(s, rec(o), '')
  expect(c({ total: NaN })).toBeTruthy(); expect(c({ total: 0 })).toBeTruthy(); expect(c({ total: 3000 })).toBeTruthy(); expect(c({ women: 34 })).toBeTruthy(); expect(c({ women: NaN })).toBeTruthy()
  expect(c({ held: false })).toBeTruthy(); expect(c({ note: 'call 0911 22 33 44' })).toBeTruthy(); expect(c({ note: 'a@b.com' })).toBeTruthy(); expect(c({ date: S.iso(S.addDays(NOW, 1)) })).toBeTruthy(); expect(c({ women: null })).toBeNull()
})
test('small groups never reach the report', () => {
  const l = (people: number, women: number, noSplit = 0): S.ReportLine => ({ indicator: '1.1', planned: 1, held: 1, notHeld: 0, people, women, noSplit })
  expect(S.peopleHidden(l(4, 2))).toBe(true); expect(S.womenHidden(l(40, 38))).toBe(true); expect(S.womenHidden(l(40, 20))).toBe(false); expect(S.totalHidden({ lines: [l(4, 2), l(40, 20)] })).toBe(true)
  const text = S.csv({ version: 1, madeAt: '', madeBy: 'sara', lines: [l(4, 3)], left: {}, summary: '', comment: '', status: 'draft', hours: null, approvedBy: null, sharedAt: null }); expect(text).toContain('Fewer than 5'); expect(text).not.toContain('"4"')
})
test('talk stays inside the work and stops contact details', () => {
  const h = who('hawa'); expect(S.say(h, 'S-12', 'Sent it now')).toBeNull(); expect(S.say(h, 'S-10', 'Hello')).toBeTruthy(); expect(S.say(h, 'report', 'Hello')).toBeTruthy(); expect(S.say(h, 'team', 'Call me on 0911223344')).toBeTruthy(); expect(S.say(h, 'team', '  ')).toBeTruthy()
  expect(S.unreadIn(who('mahlet'), 'S-12')).toBe(2); S.seeRoom(who('mahlet'), 'S-12'); expect(S.unreadIn(who('mahlet'), 'S-12')).toBe(0); expect(S.rooms(who('nahom'))).toEqual(['team'])
})
test('planning, reminders and switched off accounts', () => {
  const m = who('mahlet'), v = { indicator: '1.1', woreda: 'Dubti', site: 4, officer: 'hawa', day: S.addDays(NOW, 1), due: S.addDays(NOW, 3) }
  expect(S.plan(m, v)).toBeNull(); expect(S.plan(m, v)).toMatch(/already/); expect(S.plan(m, { ...v, day: S.addDays(NOW, 30), due: S.addDays(NOW, 31) })).toBeTruthy(); expect(S.plan(m, { ...v, site: NaN })).toBeTruthy(); expect(S.remind(m, 'S-12')).toBeNull(); expect(S.remind(m, 'S-01')).toBeTruthy()
  expect(S.setActive(who('nahom'), 'hawa', false)).toBeNull(); expect(S.enter('hawa')).toBeTruthy(); expect(S.reassign(who('mahlet'), 'S-12', 'ali')).toBeNull(); expect(S.find('S-12')!.officer).toBe('ali')
})
test('the road starts in Afambo, ends in Addis Ababa and passes every town in order', () => {
  const i = [PLACES.afambo, PLACES.asayita, PLACES.dubti, PLACES.semera, PLACES.addis].map((p) => ROAD_POINTS.indexOf(p)); expect(i[0]).toBe(0); expect(i.at(-1)).toBe(ROAD_POINTS.length - 1); expect(i).toEqual([...i].sort((a, b) => a - b))
})
test('the record on the front page is approved and adds up', () => {
  const s = S.find('S-09')!, kin = S.db.sessions.filter((x) => x.indicator === s.indicator && x.approvedAt); expect(s.woreda).toBe('Afambo'); expect(s.officer).toBe('kedija'); expect(s.approvedAt).toBeTruthy(); expect(kin.reduce((n, x) => n + x.record!.total, 0)).toBe(S.sum(S.liveLines().filter((l) => l.indicator === s.indicator), 'people'))
})
test('Ethiopian dates', () => { expect(S.ethiopian(new Date(2026, 8, 11))).toEqual([2019, 1, 1]); expect(S.ethiopian(new Date(2027, 0, 7))).toEqual([2019, 4, 29]) })
// ---- the desks that only the website has
import * as T from '../src/tools'
const fin = () => S.everyone().find((p) => p.role === 'finance')!
test('desk sample data agrees with the sessions and with its own rules', () => {
  expect(S.desk.costs.map((c) => c.session)).toEqual(S.db.sessions.map((s) => s.id))
  for (const r of S.desk.recounts) { const s = S.find(r.session)!; expect(s.approvedAt).toBeTruthy(); expect(r.reported).toBe(s.record!.total); expect(r.at > s.approvedAt!).toBe(true); expect(T.inRange(r)).toBe(true) }
  for (const v of S.desk.voices) { expect(S.hasContact(v.text + v.answer)).toBe(false); expect(T.myWoreda(who(v.by))).toBe(v.woreda); if (v.answeredAt) expect(v.answeredAt > v.at).toBe(true); if (v.toldAt) expect(v.toldAt > v.answeredAt!).toBe(true) }
  for (const g of S.desk.groups.filter((x) => x.name.startsWith('Elders'))) { const l = S.db.sessions.filter((s) => s.woreda === g.woreda && s.indicator === '2.1').at(-1); expect(g.last?.slice(0, 10)).toBe(l?.day.slice(0, 10)) }
  expect(T.progress().map((p) => Math.round(p.pct!))).toEqual([88, 79, 100]); expect(Math.round(T.timeGone())).toBe(90); expect(T.budget().map((b) => b.off)).toEqual([false, true, false, true])
})
test('the shared record never holds what the phone app does not know', () => {
  expect(S.enter('selam')).toBeNull(); expect(T.explainBudget(fin(), 'travel', 'Fuel prices went up in November')).toBeNull(); expect(T.askPaper(fin(), 'S-07')).toBeNull(); S.leave()
  expect(JSON.stringify([S.db.people, S.db.log])).not.toMatch(/selam|finance/); expect(S.desk.log.length).toBe(4)
})
test('feedback goes to an answer and back to the community, harm is never written', () => {
  const h = who('hawa'), m = who('mahlet'), n = S.desk.voices.length
  expect(T.addVoice(h, 'Question', 'In a session', 'When is the next dialogue?', null)).toMatch(/safety/); expect(T.addVoice(h, 'Concern', 'In a session', 'A long text about somebody', true)).toMatch(/safeguarding/); expect(S.desk.voices.length).toBe(n)
  expect(T.addVoice(h, 'Question', 'In a session', 'Call 0911 22 33 44 please', false)).toBeTruthy(); expect(T.addVoice(m, 'Question', 'In a session', 'When is the next dialogue?', false)).toBeTruthy(); expect(T.addVoice(h, 'Question', 'In a session', 'When is the next dialogue?', false)).toBeNull()
  const id = S.desk.voices.at(-1)!.id; expect(T.tellVoice(h, id)).toBeTruthy(); expect(T.answerVoice(h, id, 'On Monday morning')).toBeTruthy(); expect(T.answerVoice(m, id, 'On Monday morning')).toBeNull(); expect(T.tellVoice(who('ali'), id)).toBeTruthy(); expect(T.tellVoice(h, id)).toBeNull(); expect(T.voiceState(S.desk.voices.at(-1)!)).toBe('closed')
})
test('recounts, targets, payments and access follow their rules', () => {
  const d = who('dawit'), s = T.nextSheet()!; expect(T.recount(d, 'S-10', 36, '')).toMatch(/approved/); expect(T.recount(who('mahlet'), s.id, 1, '')).toBeTruthy(); expect(T.recount(d, s.id, s.record!.total - 20, '')).toMatch(/differ/); expect(T.recount(d, s.id, s.record!.total - 20, 'A page was missing')).toBeNull(); expect(T.inRange(S.desk.recounts.at(-1)!)).toBe(false); expect(T.beforeSending()[2].ok).toBe(false)
  expect(T.setGoal(d, '1.1', 0, '')).toBeTruthy(); expect(T.setGoal(d, '1.1', 140, 'One dialogue is late')).toBeNull(); expect(T.progress()[0].off).toBe(false)
  expect(T.gotPaper(fin(), 'S-12')).toMatch(/no update/); expect(T.gotPaper(fin(), 'S-07')).toBeNull(); expect(T.costState(S.desk.costs[6])).toBe('closed'); expect(T.explainBudget(who('sara'), 'travel', 'A long enough reason')).toBeTruthy()
  expect(S.setActive(who('nahom'), 'selam', false)).toBeNull(); expect(S.enter('selam')).toBeTruthy(); expect(T.setReady(who('nahom'), T.LATER[0], 'Programme director')).toBeNull(); expect(T.setReady(d, T.LATER[0], '')).toBeTruthy()
})
test('activity report and groups', () => {
  const h = who('hawa'); expect(T.monthOf(h)).toMatchObject({ planned: 4, held: 3, people: 83, women: 47 }); expect(T.sendMonth(h, 'short')).toBeTruthy(); expect(T.sendMonth(h, 'All went well in Dubti this month.')).toBeNull(); expect(T.remindMonth(who('mahlet'), 'hawa')).toBeTruthy(); expect(T.remindMonth(who('mahlet'), 'ali')).toBeNull()
  expect(T.meet(h, 'g7', '')).toBeTruthy(); expect(T.meet(h, 'g1', '2020-01-01')).toBeTruthy(); expect(T.meet(h, 'g1', '')).toBeNull(); expect(T.groupLate(S.desk.groups[0])).toBe(false)
})

// ---- the tools added to the desks
const day = (n: number) => S.addDays(NOW, n)
test('every question says who asked, where and what about, and older questions obey the new rules', () => {
  for (const v of S.desk.voices) { expect(T.TOPICS).toContain(v.topic); expect(T.GROUPS).toContain(v.group); expect(T.SHARES).toContain(v.share); if (v.session) { const s = S.find(v.session)!; expect([s.woreda, s.site, s.officer]).toEqual([v.woreda, v.site, v.by]); expect(v.at >= s.day).toBe(true); expect(v.way).toBe('In a session') } else expect(v.way).not.toBe('In a session'); expect(v.site == null || !!T.siteOf(v.woreda, v.site)).toBe(true) }
  for (const b of S.desk.book) expect(T.TOPICS).toContain(b.topic)
  for (const a of S.desk.actions) { expect(S.everyone().some((p) => p.id === a.owner)).toBe(true); if (a.from) expect(S.desk.voices.some((v) => v.id === a.from && v.answeredAt)).toBe(true) }
  for (const s of S.db.sessions) expect(T.siteOf(s.woreda, s.site)?.state).not.toBe('closed')
})
test('an answer that does not help goes back, a promise becomes an action', () => {
  const m = who('mahlet'), k = who('kedija'), h = who('hawa')
  expect(T.addVoice(h, 'Question', 'In a session', 'When is the next dialogue?', false, { session: 'S-10' })).toMatch(/your own/)
  expect(T.answerVoice(m, 'V-6', 'No religious text asks for it.', { text: 'Bring a leader', owner: 'nobody', due: day(3) })).toBeTruthy(); expect(S.desk.voices.find((v) => v.id === 'V-6')!.answeredAt).toBeNull()
  expect(T.answerVoice(m, 'V-6', 'No religious text asks for it.', { text: 'Invite a religious leader to the next dialogue', owner: 'kedija', due: day(3) }, true)).toBeNull()
  expect(S.desk.actions.at(-1)).toMatchObject({ owner: 'kedija', from: 'V-6' }); expect(S.desk.book.at(-1)!.a).toBe('No religious text asks for it.')
  expect(T.tellVoice(k, 'V-6', false, '')).toBeTruthy(); expect(T.tellVoice(k, 'V-6', false, 'They want to hear it from a leader.')).toBeNull(); const v = S.desk.voices.find((x) => x.id === 'V-6')!; expect(T.voiceState(v)).toBe('open'); expect(v.story.map((x) => x.kind)).toEqual(['written', 'answered', 'again'])
  const id = S.desk.actions.at(-1)!.id; expect(T.closeAction(m, id)).toBeTruthy(); expect(T.closeAction(k, id)).toBeNull(); expect(T.addAction(h, 'A long enough text', 'ali', day(1))).toBeTruthy(); expect(T.addAction(m, 'A long enough text', 'ali', day(-1))).toBeTruthy()
})
test('nobody plans a session in a closed place', () => {
  const m = who('mahlet'), v = { indicator: '1.1', woreda: 'Dubti', site: 2, officer: 'hawa', day: day(1), due: day(3) }
  expect(T.setSite(who('hawa'), 'Dubti', 2, 'closed', 'The road is cut')).toBeTruthy(); expect(T.setSite(m, 'Dubti', 2, 'closed', '')).toBeTruthy(); expect(T.setSite(m, 'Dubti', 2, 'closed', 'The road is cut')).toBeNull(); expect(S.plan(m, v)).toMatch(/closed/); expect(S.noticesOf(who('hawa')).some((n) => n.title.startsWith('Do not travel'))).toBe(true)
  expect(T.setSite(m, 'Dubti', 2, 'open', '')).toBeNull(); expect(S.plan(m, v)).toBeNull()
})
test('counting by touch never goes below zero and belongs to mobilizers', () => {
  const h = who('hawa'); T.count(h, 'women', 1); T.count(h, 'girls', 1); T.count(h, 'men', 1); T.count(h, 'men', -1); T.count(h, 'men', -1); expect(T.tallySum(T.tallyOf(h))).toBe(2); expect(T.count(who('sara'), 'men', 1)).toBeTruthy(); T.clearTally(h); expect(T.tallySum(T.tallyOf(h))).toBe(0)
})
test('every desk starts with work that is really open, and it leaves the list when done', () => {
  for (const p of S.everyone().filter((x) => x.role !== 'board')) { const l = T.tasksOf(p); expect(l.length, p.id).toBeGreaterThan(0); expect(l.map((x) => x.when)).toEqual([...l.map((x) => x.when)].sort((a, b) => ['late', 'today', 'soon'].indexOf(a) - ['late', 'today', 'soon'].indexOf(b))) }
  const h = who('hawa'); expect(T.tasksOf(h)[0]).toMatchObject({ page: 'my', id: 'S-12', when: 'late' }); expect(S.save(h, 'S-12', rec())).toBeNull(); expect(T.tasksOf(h).some((x) => x.id === 'S-12')).toBe(false); expect(T.tasksOf(who('dawit')).some((x) => x.id === 'S-12')).toBe(true)
})
test('alerts for the finance desk stay out of the shared record', () => {
  expect(T.nudge(who('sara'), 'finance', '2 budget lines need a reason')).toBeNull(); expect(S.db.notices.some((n) => n.to === 'selam')).toBe(false); expect(S.noticesOf(fin()).length).toBe(1); S.seeNotices(fin()); expect(S.noticesOf(fin())[0].seen).toBe(true); expect(T.setWord(who('dawit'), 'Yes', 'x')).toBeTruthy()
})
