// Records of the desks that only exist on the website: groups, community feedback, targets, recounts, money, readiness.
// They live under their own key, so the record shared with the phone app keeps its shape.
import type { LogLine, Person } from './store'
import type { Org } from './org'
import { seedStaff, type WorkData } from './work'
export interface Group { id: string; woreda: string; name: string; last: string | null; next: string | null }
export type Kind = 'Question' | 'Suggestion' | 'Concern' | 'Thanks'
export interface Step { by: string; kind: 'written' | 'answered' | 'told' | 'again'; text: string; at: string }
/** What a question needs so that somebody who was not there can answer it. Never who the person is, only the kind of group. */
export interface More { topic: string; group: string; share: string; site: number | null; session: string; soon: boolean }
export interface Voice extends More { id: string; woreda: string; by: string; kind: Kind; way: string; text: string; at: string; answer: string; answeredAt: string | null; toldAt: string | null; story: Step[] }
export interface Answer { id: string; topic: string; q: string; a: string; from: string; url: string; first: string }
export interface Action { id: string; text: string; owner: string; due: string; by: string; at: string; doneAt: string | null; from: string }
export type Gate = 'open' | 'ask' | 'closed'
export interface Site { id: string; woreda: string; site: number; state: Gate; note: string; at: string; by: string }
export interface Tally { session: string; women: number; girls: number; men: number; boys: number }
export interface Note { text: string; done: boolean }
export interface Alert { to: string; title: string; text: string; ref: string; at: string; seen: boolean }
export interface Recount { session: string; reported: number; found: number; note: string; by: string; at: string }
export interface Budget { id: string; name: string; plan: number; other: number; why: string }
export interface Cost { session: string; amount: number; paper: boolean; own?: boolean }
/** A payment that belongs to a budget line and not to a session: fuel, airtime, printing. */
export interface Spend { id: string; line: string; what: string; amount: number; paper: boolean; at: string; by: string }
export interface Desk {
  staff: Person[]; log: LogLine[]; groups: Group[]; voices: Voice[]; goals: Record<string, number>; why: Record<string, string>
  recounts: Recount[]; budget: Budget[]; costs: Cost[]; months: Record<string, { text: string; at: string }>; ready: Record<string, { owner: string; at: string }>; kept: Record<string, string>; n: number
  book: Answer[]; actions: Action[]; sites: Site[]; alerts: Alert[]; prep: Record<string, string[]>; tally: Record<string, Tally>; notes: Record<string, Note[]>; words: Record<string, string>; org: Org; work: WorkData; spent?: Spend[]
}
export const goodDesk = (d: any): d is Desk => !!d && ['staff', 'log', 'groups', 'voices', 'recounts', 'budget', 'costs', 'book', 'actions', 'sites', 'alerts'].every((k) => Array.isArray(d[k])) && ['goals', 'why', 'months', 'ready', 'kept', 'prep', 'tally', 'notes', 'words'].every((k) => d[k] && typeof d[k] === 'object')
const FAQ = 'https://www.unfpa.org/resources/female-genital-mutilation-fgm-frequently-asked-questions'
export function seedDesk(at: (day: number, h: number, m?: number) => string): Omit<Desk, 'org' | 'work'> {
  const g = (id: string, woreda: string, name: string, last: number | null, next: number | null): Group => ({ id, woreda, name, last: last === null ? null : at(last, 10), next: next === null ? null : at(next, 10) })
  const v = (n: number, woreda: string, by: string, kind: Kind, way: string, more: [topic: string, group: string, share: string, site: number | null, session: string, soon?: boolean], text: string, day: number, answer = '', answered: number | null = null, told: number | null = null): Voice => {
    const [topic, group, share, site, session, soon = false] = more, when = at(day, 15, n * 6), a = answered === null ? null : at(answered, 9, 30), b = told === null ? null : at(told, 16, 10)
    return { id: 'V-' + n, woreda, by, kind, way, topic, group, share, site, session, soon, text, at: when, answer, answeredAt: a, toldAt: b, story: [{ by, kind: 'written', text, at: when }, ...(a ? [{ by: 'mahlet', kind: 'answered' as const, text: answer, at: a }] : []), ...(b ? [{ by, kind: 'told' as const, text: 'Told in the next session', at: b }] : [])] }
  }
  const site = (woreda: string, n: number, state: Gate, note: string, day: number): Site => ({ id: `${woreda} ${n}`, woreda, site: n, state, note, at: at(day, 8, 15), by: 'mahlet' })
  return {
    staff: [{ id: 'selam', name: 'Selam H.', role: 'finance', active: true }, ...seedStaff()], log: [],
    groups: [
      g('g1', 'Dubti', 'Elders and clan leaders', -31, 3), g('g2', 'Dubti', 'Youth Advisory Group', -9, null), g('g3', 'Dubti', 'Mothers and caregivers', -18, 2),
      g('g4', 'Asayita', 'Elders and clan leaders', -14, null), g('g5', 'Asayita', 'Youth Advisory Group', -5, 9), g('g6', 'Asayita', 'Religious leaders', -14, null),
      g('g7', 'Afambo', 'Elders and clan leaders', null, null), g('g8', 'Afambo', 'Youth Advisory Group', -11, 4), g('g9', 'Afambo', 'Mothers and caregivers', -6, null),
    ],
    voices: [
      v(1, 'Asayita', 'ali', 'Suggestion', 'From a group leader', ['Time and place', 'Teachers and students', 'Most of the group', 1, ''], 'The school club would like to meet twice a month.', -24, 'Agreed from January. Ali will plan the second meeting.', -21, -19),
      v(2, 'Dubti', 'hawa', 'Suggestion', 'From a group leader', ['Time and place', 'Elders and clan leaders', 'Most of the group', 2, '', true], 'Please do not plan a dialogue on market day. Many people come late.', -7),
      v(3, 'Afambo', 'kedija', 'Question', 'From a group leader', ['How we use the numbers', 'Elders and clan leaders', 'A few people', 1, ''], 'The elders ask who reads the numbers we collect.', -4),
      v(4, 'Dubti', 'hawa', 'Thanks', 'In a session', ['Health', 'Mothers and caregivers', 'Most of the group', 3, 'S-07'], 'Mothers say the talk about health was clear and useful.', -17, 'Thank you. We will use the same speaker again.', -15, -12),
      v(5, 'Afambo', 'kedija', 'Concern', 'From a group leader', ['Time and place', 'Elders and clan leaders', 'About half', 2, '', true], 'The way to site 2 is long in the heat. Older people cannot come.', -9, 'We will look for a place closer to the village and tell you before the next session.', -6),
      v(6, 'Afambo', 'kedija', 'Question', 'In a session', ['Religion', 'Men', 'A few people', 2, 'S-10', true], 'Some men say our religion asks for this. What should we answer them?', -6),
      v(7, 'Dubti', 'hawa', 'Question', 'From a group leader', ['Health', 'Mothers and caregivers', 'About half', 3, ''], 'If a nurse does it in a clinic, is it safe then?', -3),
      v(8, 'Asayita', 'ali', 'Question', 'In a session', ['Marriage and school', 'Teachers and students', 'A few people', 2, 'S-11'], 'How old must a girl be before she may marry?', -5, 'The federal Family Code says 18 years, for women and for men. We will invite the woreda justice office to explain it.', -3),
      v(9, 'Asayita', 'ali', 'Concern', 'In a session', ['Marriage and school', 'Local leaders', 'About half', 1, 'S-08'], 'Girls leave the club early because the water is far and they must fetch it.', -14, 'The club can start one hour later. Ali will agree the new time with the teachers.', -12, -9),
    ],
    book: [
      { id: 'B-1', topic: 'Religion', q: 'Does our religion ask for it?', a: 'No. No religious text promotes it. Ask a religious leader you trust to say this in the session, people listen to them.', from: 'UNFPA, frequently asked questions', url: FAQ, first: '' },
      { id: 'B-2', topic: 'Health', q: 'Is it good for health?', a: 'No, there is no benefit for health. Bleeding and infection can be so bad that a girl dies. Later there can be problems when she gives birth.', from: 'UNFPA, frequently asked questions', url: FAQ, first: '' },
      { id: 'B-3', topic: 'Health', q: 'Is it safe when a nurse does it?', a: 'No. It can never be safe. When a health worker does it, people only believe it is safe.', from: 'UNFPA, frequently asked questions', url: FAQ, first: '' },
      { id: 'B-4', topic: 'Law', q: 'Is it against the law?', a: 'Yes. The Criminal Code of Ethiopia forbids it, in articles 565 and 566.', from: 'GFMER, summary of the law', url: 'https://gfmer.ch/srr/Ethiopia.htm', first: '' },
      { id: 'B-5', topic: 'Marriage and school', q: 'How old must a girl be before she may marry?', a: 'The federal Family Code says 18 years, for women and for men.', from: 'Antislavery in Domestic Legislation, Ethiopia', url: 'https://antislaverylaw.ac.uk/country/ethiopia/', first: 'Ask the woreda justice office what applies in Afar before you say this in a session.' },
      { id: 'B-6', topic: 'How we use the numbers', q: 'Who reads the numbers you collect?', a: 'The project office, the MERL officer and the partner. They see how many people came. They never see a name.', from: 'Our team', url: '', first: '' },
    ],
    actions: [
      { id: 'A-1', text: 'Agree a later start for the school club with the teachers', owner: 'ali', due: at(-8, 0), by: 'mahlet', at: at(-12, 9, 31), doneAt: at(-9, 16, 0), from: 'V-9' },
      { id: 'A-2', text: 'Number the lines on every attendance sheet', owner: 'kedija', due: at(-2, 0), by: 'dawit', at: at(-16, 11, 5), doneAt: null, from: '' },
      { id: 'A-3', text: 'Find a meeting place closer to the village, Afambo site 2', owner: 'mahlet', due: at(3, 0), by: 'mahlet', at: at(-6, 9, 31), doneAt: null, from: 'V-5' },
    ],
    sites: [
      site('Dubti', 1, 'open', '', -2), site('Dubti', 2, 'ask', 'No signal on the way. Tell the office before you leave and when you are back.', -2), site('Dubti', 3, 'open', '', -2),
      site('Asayita', 1, 'open', '', -3), site('Asayita', 2, 'open', '', -9),
      site('Afambo', 1, 'open', '', -1), site('Afambo', 2, 'ask', 'The way is long in the heat. Start early and take water.', -1), site('Afambo', 3, 'open', '', -1),
    ],
    alerts: [], prep: {}, tally: {}, notes: {}, words: {},
    goals: { '1.1': 150, '1.2': 160, '2.1': 40 }, why: {},
    recounts: [{ session: 'S-01', reported: 34, found: 34, note: '', by: 'dawit', at: at(-30, 11) }, { session: 'S-06', reported: 45, found: 42, note: 'Three lines on the sheet were counted twice.', by: 'dawit', at: at(-16, 11) }],
    budget: [{ id: 'sessions', name: 'Community sessions', plan: 125000, other: 0, why: '' }, { id: 'travel', name: 'Travel to sites', plan: 60000, other: 61500, why: '' }, { id: 'phones', name: 'Phones and airtime', plan: 24000, other: 19800, why: '' }, { id: 'print', name: 'Printing and materials', plan: 18000, other: 9900, why: '' }],
    costs: [9200, 7400, 9650, 12300, 9100, 7900, 9400, 11800, 7650, 9300, 8100, 9000].map((amount, i) => ({ session: 'S-' + String(i + 1).padStart(2, '0'), amount, paper: ![6, 10, 11].includes(i) })),
    months: { kedija: { text: 'All sessions in Afambo took place. The way to site 2 is hard for older people, a closer place would help.', at: at(-2, 14, 20) } },
    ready: {}, kept: {}, n: 9,
  }
}
