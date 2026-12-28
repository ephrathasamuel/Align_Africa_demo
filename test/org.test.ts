import { beforeEach, expect, test } from 'vitest'
import * as S from '../src/store'
import * as O from '../src/org'
import * as G from '../src/guard'
import * as M from '../src/many'
import * as T from '../src/tools'
let at = new Date(2026, 11, 28, 12); const who = (id: string) => S.everyone().find((p) => p.id === id)!, admin = () => who('nahom'), boss = () => who('tesfaye')
beforeEach(() => { at = new Date(2026, 11, 28, 12); S.start(() => new Date(at)); S.reset() })

test('fingerprint, signature and six digits give the published values', () => {
  expect(G.print('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'); expect(G.print('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  for (const n of [55, 56, 63, 64, 65, 200]) expect(G.print('a'.repeat(n))).toHaveLength(64)
  expect(G.sign('Jefe', 'what do ya want for nothing?')).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843')
  const s = '12345678901234567890123456789012'; expect([59, 1111111109, 1234567890, 2000000000].map((t) => G.code(s, t * 1000))).toEqual(['119246', '084774', '819424', '698825'])
})
test('the locked copy opens only with its password, and one changed letter closes it', async () => {
  const f = await G.lock(S.copyText(), 'four words are enough'); expect(JSON.stringify(f)).not.toContain('Afambo'); expect(await G.unlock(f, 'four words are enougH')).toBeNull()
  const bent = { ...f, data: (f.data[0] === 'A' ? 'B' : 'A') + f.data.slice(1) }; expect(await G.unlock(bent, 'four words are enough')).toBeNull()
  const t = (await G.unlock(f, 'four words are enough'))!; expect(t).toBe(S.copyText()); O.invite(admin(), 'Lensa D.', 'officer', 'Dubti'); expect(S.db.people).toHaveLength(9)
  expect(S.restore(who('sara'), t)).toBeTruthy(); expect(S.restore(admin(), '{}')).toBeTruthy(); expect(S.restore(admin(), t)).toBeNull(); expect(S.db.people).toHaveLength(8); expect(O.checkLog().ok).toBe(true)
}, 20000)
test('leaders need the second step, five wrong codes rest the account', () => {
  expect(O.enter('hawa')).toBeNull(); expect(O.enter('nahom')).toMatch(/not right/); const c = () => G.code(O.secretOf('nahom'), +at)
  for (let i = 0; i < 4; i++) O.enter('nahom', '000000'); expect(O.enter('nahom', c())).toMatch(/five minutes/); at = new Date(+at + 6 * 6e4); expect(O.enter('nahom', c())).toBeNull(); expect(S.user()!.id).toBe('nahom')
  expect(O.setRule(who('sara'), 'off', 60)).toBeTruthy(); expect(O.setRule(admin(), 'off', 15)).toBeNull(); expect(O.enter('tesfaye')).toBeNull(); expect(O.setRule(admin(), 'all', 7)).toBeTruthy()
})
test('access that matters needs a second person, and nobody decides about themselves', () => {
  expect(O.invite(boss(), 'Lensa D.', 'officer', 'Dubti')).toBeTruthy(); expect(O.invite(admin(), 'Le', 'officer', 'Dubti')).toBeTruthy(); expect(O.invite(admin(), 'hawa  m.', 'officer', 'Dubti')).toMatch(/already/); expect(O.invite(admin(), 'Call 0900 000 000', 'officer', 'Dubti')).toBeTruthy(); expect(O.invite(admin(), 'Lensa D.', 'officer', 'Dubti', '2026-12-28')).toMatch(/after today/)
  expect(O.invite(admin(), 'Musa R.', 'reviewer')).toBeNull(); expect(S.everyone().some((p) => p.name === 'Musa R.')).toBe(false); const a = O.openAsks()[0]
  expect(S.noticesOf(boss())[0].title).toBe('Access to decide'); expect(T.tasksOf(boss()).some((t) => t.page === 'asks')).toBe(true); expect(O.decideAsk(admin(), a.id, true)).toBeTruthy(); expect(O.decideAsk(boss(), a.id, true)).toBeNull(); expect(S.db.people.at(-1)).toMatchObject({ name: 'Musa R.', role: 'reviewer', active: true })
  O.invite(admin(), 'Finance T.', 'finance'); O.decideAsk(boss(), O.openAsks()[0].id, true); expect(S.db.people.some((p) => p.role === 'finance')).toBe(false); expect(S.desk.staff.filter((p) => p.role === 'finance')).toHaveLength(2)
  expect(O.changeWork(admin(), 'hawa', 'coordinator')).toMatch(/open sessions/); expect(O.changeWork(admin(), 'tesfaye', 'coordinator')).toMatch(/second person/); expect(O.changeWork(admin(), 'nahom', 'director')).toMatch(/own/); expect(O.changeWork(admin(), 'sara', 'finance')).toMatch(/own account/)
  expect(O.changeWork(admin(), 'dawit', 'coordinator')).toBeNull(); expect(who('dawit').role).toBe('reviewer'); O.decideAsk(boss(), O.openAsks()[0].id, false); expect(who('dawit').role).toBe('reviewer')
})
test('an account with a last day closes by itself', () => {
  O.setRule(admin(), 'off', 60); expect(O.setEnd(admin(), 'sara', '2026-12-30')).toBeNull(); expect(O.enter('sara')).toBeNull(); at = new Date(2026, 11, 30, 9); expect(S.user()!.id).toBe('sara'); at = new Date(2026, 11, 31, 9); expect(S.user()).toBeNull(); expect(O.enter('sara')).toMatch(/last day/)
})
test('the seals show a changed, a missing and an added line', () => {
  O.setRule(admin(), 'all', 30); const c = O.checkLog(); expect(c.ok).toBe(true); expect(c.lines).toBe(S.allLog().length)
  const l = S.db.log.map((x) => ({ ...x })); l[5].text = 'Something else'; expect(O.checkLog(l)).toMatchObject({ ok: false, at: 5 }); expect(O.checkLog(S.db.log.slice(0, -1)).ok).toBe(false); expect(O.checkLog(S.db.log.slice(1)).at).toBe(0)
})
test('an incident with personal data runs against 72 hours', () => {
  expect(O.addIncident(boss(), 'A phone was lost in Dubti', 'Personal data')).toBeTruthy(); expect(O.addIncident(admin(), 'A phone was lost in Dubti', 'Not known yet')).toBeNull(); const i = () => S.desk.org.incidents[0]
  expect(O.hoursLeft(i())).toBe(72); at = new Date(+at + 73 * 36e5); expect(O.hoursLeft(i())).toBe(-1); expect(T.tasksOf(admin())[0].page).toBe('security'); expect(O.incidentStep(admin(), i().id, 'close', 'Phones get a screen lock')).toMatch(/find out/)
  expect(O.incidentStep(admin(), i().id, 'told')).toBeNull(); expect(O.incidentStep(admin(), i().id, 'close', 'no')).toBeTruthy(); expect(O.incidentStep(admin(), i().id, 'close', 'Phones get a screen lock')).toBeNull(); expect(O.incidentStep(admin(), i().id, 'told')).toBeTruthy()
})
test('the overview adds up, and a filter never invents people', () => {
  const v = { prog: '', region: '', kind: '', months: 12 }, all = M.everything(), x = M.look(all, v); expect(x.by.reduce((n, b) => n + b.people, 0)).toBe(x.now.people); expect(x.regions.reduce((n, r) => n + r.people, 0)).toBe(x.now.people); expect(x.regions.reduce((n, r) => n + r.goal, 0)).toBeGreaterThanOrEqual(x.goal - 3)
  const p = M.look(all, { ...v, prog: 'f4b' }); expect(p.now).toMatchObject({ people: 298, women: 168, sessions: 9, waiting: 2 }); expect(p.goal).toBe(350); expect(M.sample(500)).toEqual(M.sample(500)); expect(all.every((r) => r.women <= r.total && r.day >= 0)).toBe(true); expect(M.flags(x).map((f) => f.region)).toContain('Harari')
})
test('files for others hold approved numbers only and nothing small', () => {
  const d = JSON.parse(M.dhis2()), sum = (e: string) => d.dataValues.filter((x: any) => x.dataElement.endsWith(e)).reduce((n: number, x: any) => n + +x.value, 0); expect(sum('_PEOPLE')).toBe(298); expect(sum('_WOMEN_GIRLS')).toBe(168); expect(d.dataValues.every((x: any) => /^\d{6}$/.test(x.period))).toBe(true)
  S.find('S-08')!.record!.total = 4; expect(M.flat()).not.toMatch(/2\.1,1,4/); expect(JSON.parse(M.dhis2()).dataValues.some((x: any) => +x.value < S.SMALL)).toBe(false); expect(M.iati()).toContain('<actual value="132"/>'); expect(M.table([['=1+1', 'a,b']])).toContain(`'=1+1,"a,b"`)
  const k = M.kobo(M.KOBO()) as M.Checked[]; expect(k.map((r) => !r.why)).toEqual([true, false, false, false, true]); expect(M.kobo('a;b')).toMatch(/first line/)
})
