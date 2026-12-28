// The view over many programmes, and the files other systems read.
// The pilot is the living record of this demo. The other two programmes are made up, to show how the pages hold more work.
import * as S from './store'
import { print } from './guard'
export interface Row { id: string; prog: string; region: string; kind: string; day: number; total: number; women: number; wait: number; ok: boolean }
export const PROGS: [string, string][] = [['f4b', 'Future4Binti pilot'], ['b', 'Sample programme B'], ['c', 'Sample programme C']]
const AREAS: Record<string, string[]> = { b: ['Afar', 'Gambella', 'Amhara', 'Benishangul Gumuz', 'Harari'], c: ['Amhara', 'Benishangul Gumuz', 'Gambella'] }
export const REGIONS = ['Afar', 'Amhara', 'Benishangul Gumuz', 'Gambella', 'Harari']
/** How many sessions a region holds, how large they are, how fast they are checked. Made up, but different, so the page has something to say. */
const SHAPE: Record<string, [number, number, number]> = { 'b Afar': [.6, 31, 3], 'b Gambella': [1.1, 36, 4], 'b Amhara': [1.7, 41, 3], 'b Benishangul Gumuz': [1.2, 38, 2], 'b Harari': [.5, 27, 9], 'c Amhara': [1.5, 44, 3], 'c Benishangul Gumuz': [.9, 33, 4], 'c Gambella': [.6, 30, 7] }
export const MONTHS = 24
const dice = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
/** Always the same sample for the same size. */
export function sample(n: number): Row[] {
  const r = dice(39), l = Object.entries(AREAS).flatMap(([p, a]) => a.map((x) => [p, x] as const)), all = l.reduce((x, [p, a]) => x + SHAPE[`${p} ${a}`][0], 0), days = MONTHS * 30.4, out: Row[] = []
  for (let i = 0; i < n; i++) {
    let x = r() * all, k = 0; while (k < l.length - 1 && (x -= SHAPE[`${l[k][0]} ${l[k][1]}`][0]) > 0) k++
    const [prog, region] = l[k], [, size, slow] = SHAPE[`${prog} ${region}`], day = Math.floor(days * r() ** 1.25), kind = S.INDICATORS[r() < .5 ? 0 : r() < .6 ? 1 : 2].id, total = Math.max(8, Math.round(size * (kind === '2.1' ? .6 : 1) * (.65 + r() * .7))), wait = 1 + Math.floor(slow * (.4 + r() * 1.3))
    out.push({ id: `${prog.toUpperCase()}-${String(i + 1).padStart(5, '0')}`, prog, region, kind, day, total, women: Math.round(total * (kind === '2.1' ? .28 + r() * .16 : .5 + r() * .2)), wait, ok: day > wait })
  }
  return out
}
let kept: Row[] | null = null
export const pilotRows = (): Row[] => S.db.sessions.filter((s) => s.record?.held).map((s) => ({ id: s.id, prog: 'f4b', region: 'Afar', kind: s.indicator, day: S.daysBetween(S.when(s.record!.date), S.now()), total: s.record!.total, women: s.record!.women ?? 0, wait: s.approvedAt ? S.daysBetween(S.when(s.record!.date), S.when(s.approvedAt)) : 0, ok: !!s.approvedAt }))
export const everything = () => [...pilotRows(), ...(kept ??= sample(2400))]
export interface View { prog: string; region: string; kind: string; months: number }
/** Months are calendar months, the running one included. Month 0 is now. */
export const monthOf = (day: number) => { const n = S.now(), d = S.addDays(n, -day); return (n.getFullYear() - d.getFullYear()) * 12 + n.getMonth() - d.getMonth() }
export const pick = (l: Row[], v: View) => l.filter((r) => (!v.prog || r.prog === v.prog) && (!v.region || r.region === v.region) && (!v.kind || r.kind === v.kind))
const mid = (l: number[]) => { const a = [...l].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null }
export const sums = (l: Row[]) => { const ok = l.filter((r) => r.ok), people = ok.reduce((n, r) => n + r.total, 0), women = ok.reduce((n, r) => n + r.women, 0); return { sessions: ok.length, people, women, share: people ? (women / people) * 100 : null, waiting: l.length - ok.length, days: mid(ok.map((r) => r.wait)) } }
/** Sample goals for each month, set a little above what a good month brings. The pilot keeps the goals of the MERL officer, spread over its two months. */
const GOAL: Record<string, number> = { 'b Afar': 215, 'b Gambella': 520, 'b Amhara': 900, 'b Benishangul Gumuz': 560, 'b Harari': 235, 'c Amhara': 950, 'c Benishangul Gumuz': 360, 'c Gambella': 240 }
const PART: Record<string, number> = { '1.1': .53, '1.2': .32, '2.1': .15 }
export function goal(v: View, region = v.region) {
  let n = 0; for (const [k, g] of Object.entries(GOAL)) { const [p, ...a] = k.split(' '); if ((!v.prog || v.prog === p) && (!region || region === a.join(' '))) n += g * v.months * (v.kind ? PART[v.kind] : 1) }
  if ((!v.prog || v.prog === 'f4b') && (!region || region === 'Afar')) n += Object.entries(S.desk.goals).filter(([k]) => !v.kind || k === v.kind).reduce((a, [, g]) => a + g, 0)
  return Math.round(n)
}
export function look(l: Row[], v: View) {
  const mine = pick(l, v).map((r) => ({ r, m: monthOf(r.day) })), at = mine.filter((x) => x.m < v.months).map((x) => x.r), old = mine.filter((x) => x.m >= v.months && x.m < v.months * 2).map((x) => x.r)
  const by = Array.from({ length: v.months }, (_, i) => { const m = v.months - 1 - i, n = S.now(); return { m, date: new Date(n.getFullYear(), n.getMonth() - m, 15), ...sums(mine.filter((x) => x.m === m).map((x) => x.r)) } })
  const regions = REGIONS.filter((a) => (!v.region || a === v.region) && goal(v, a) > 0).map((a) => ({ region: a, goal: goal(v, a), ...sums(at.filter((r) => r.region === a)) })).sort((a, b) => a.people / a.goal - b.people / b.goal)
  return { rows: at.sort((a, b) => a.day - b.day || (a.id < b.id ? 1 : -1)), now: sums(at), before: old.length >= 20 ? sums(old) : null, by, regions, goal: goal(v) }
}
/** What a director should look at first, from the same numbers. */
export const flags = (x: ReturnType<typeof look>) => x.regions.flatMap((r) => { const p = Math.round((r.people / r.goal) * 100); return [...(p < 85 ? [{ region: r.region, kind: 'low' as const, n: p }] : []), ...((r.days ?? 0) > 7 ? [{ region: r.region, kind: 'slow' as const, n: r.days! }] : [])] }).slice(0, 4)

// ---- files for other systems. Only approved numbers, and never a group that is too small
const cell = (x: string | number) => { let s = String(x); if (typeof x === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
export const table = (l: (string | number)[][]) => '\ufeff' + l.map((r) => r.map(cell).join(',')).join('\r\n')
const few = (n: number) => n > 0 && n < S.SMALL
const ok = () => S.db.sessions.filter((s) => s.approvedAt && s.record!.held)
const groups = () => { const m = new Map<string, { kind: string; woreda: string; period: string; people: number; women: number; sessions: number }>(); for (const s of ok()) { const period = s.record!.date.slice(0, 7), k = [s.indicator, s.woreda, period].join('|'), g = m.get(k) ?? { kind: s.indicator, woreda: s.woreda, period, people: 0, women: 0, sessions: 0 }; g.people += s.record!.total; g.women += s.record!.women ?? 0; g.sessions++; m.set(k, g) } return [...m.values()].sort((a, b) => (a.period + a.kind + a.woreda < b.period + b.kind + b.woreda ? -1 : 1)) }
export const flat = () => table([['period', 'woreda', 'indicator', 'sessions', 'people', 'women_and_girls'], ...groups().map((g) => [g.period, g.woreda, g.kind, g.sessions, few(g.people) ? '' : g.people, few(g.people) || few(g.women) || few(g.people - g.women) ? '' : g.women])])
export const dhis2 = () => JSON.stringify({ dataSet: 'F4B_MONTHLY', dataValues: groups().flatMap((g) => { const c = { period: g.period.replace('-', ''), orgUnit: 'ET_AFAR_' + g.woreda.toUpperCase() }, e = 'F4B_' + g.kind.replace('.', '_'); return few(g.people) ? [] : [{ dataElement: e + '_PEOPLE', ...c, value: String(g.people) }, ...(few(g.women) || few(g.people - g.women) ? [] : [{ dataElement: e + '_WOMEN_GIRLS', ...c, value: String(g.women) }])] }) }, null, 2)
const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export const iati = () => S.INDICATORS.map((i) => { const l = S.liveLines().find((x) => x.indicator === i.id)!; return S.peopleHidden(l) ? '' : `<result type="1">\n  <title><narrative>${xml(i.text)}</narrative></title>\n  <indicator measure="1">\n    <title><narrative>${xml(i.text)}</narrative></title>\n    <period>\n      <period-start iso-date="${S.db.from.slice(0, 10)}"/>\n      <period-end iso-date="${S.db.to.slice(0, 10)}"/>\n      <target value="${S.desk.goals[i.id] ?? 0}"/>\n      <actual value="${l.people}"/>\n    </period>\n  </indicator>\n</result>` }).filter(Boolean).join('\n')
export const api = () => JSON.stringify({ data: ok().slice(-2).map((s) => ({ id: s.id, indicator: s.indicator, woreda: s.woreda, site: s.site, date: s.record!.date.slice(0, 10), people: s.record!.total, women_and_girls: s.record!.women, approved_at: s.approvedAt!.slice(0, 19) })), next: null }, null, 2)

/** Rows from KoboToolbox, checked with the rules of the phone before anybody sees them. Kobo writes a semicolon between the fields. */
export const KOBO = () => { const d = (n: number) => S.dayValue(S.addDays(S.now(), n)); return `date;woreda;site;indicator;people;women_and_girls;note\n${d(-2)};Asayita;1;1.2;41;23;\n${d(-1)};Dubti;3;1.1;28;35;\n${d(-1)};Afambo;2;1.1;30;18;Call 0900 000 000\n${d(3)};Dubti;1;1.1;33;20;\n${d(-3)};Afambo;1;2.1;19;7;` }
export interface Checked { line: string[]; why: string }
export function kobo(text: string): Checked[] | string {
  const [head, ...l] = text.trim().split(/\r?\n/).map((x) => x.split(';').map((y) => y.trim().replace(/^"|"$/g, ''))), want = ['date', 'woreda', 'site', 'indicator', 'people', 'women_and_girls', 'note']
  if (want.some((x, i) => head[i] !== x)) return 'The first line must name the fields, in the same order as in the sample.'
  if (!l.length) return 'There is no row under the first line.'
  if (l.length > 500) return 'Bring at most 500 rows at once.'
  return l.map((c) => {
    const [date, woreda, site, kind, p, w, note = ''] = c, n = Number(p), f = Number(w), d = /^\d{4}-\d\d-\d\d$/.test(date) ? S.fromDay(date) : null
    const why = !d || isNaN(+d) ? 'The date is not readable.' : S.daysBetween(S.now(), d) > 0 ? 'The date is in the future.' : !S.WOREDAS.includes(woreda) ? 'This woreda is not in the pilot.' : !/^[1-9]\d?$/.test(site) ? 'The site number is missing.' : !S.INDICATORS.some((i) => i.id === kind) ? 'This kind of session is not known.' : !/^\d+$/.test(p) || n < 1 || n > 2000 ? 'The number of people is not possible.' : w !== '' && (!/^\d+$/.test(w) || f > n) ? 'Women and girls cannot be more than the total.' : S.hasContact(note) ? 'The note has a phone number or an email address.' : S.db.sessions.some((s) => s.record && s.woreda === woreda && String(s.site) === site && s.indicator === kind && s.record.date.slice(0, 10) === date) ? 'We already have this session.' : ''
    return { line: c, why }
  })
}
export const mark = (s: string) => print(s).slice(0, 12)
