// Records of the desks that only exist on the website: groups, community feedback, targets, recounts, money, readiness.
// They live under their own key, so the record shared with the phone app keeps its shape.
import type { LogLine, Person } from './store'
export interface Group { id: string; woreda: string; name: string; last: string | null; next: string | null }
export type Kind = 'Question' | 'Suggestion' | 'Concern' | 'Thanks'
export interface Voice { id: string; woreda: string; by: string; kind: Kind; way: string; text: string; at: string; answer: string; answeredAt: string | null; toldAt: string | null }
export interface Recount { session: string; reported: number; found: number; note: string; by: string; at: string }
export interface Budget { id: string; name: string; plan: number; other: number; why: string }
export interface Cost { session: string; amount: number; paper: boolean }
export interface Desk {
  staff: Person[]; log: LogLine[]; groups: Group[]; voices: Voice[]; goals: Record<string, number>; why: Record<string, string>
  recounts: Recount[]; budget: Budget[]; costs: Cost[]; months: Record<string, { text: string; at: string }>; ready: Record<string, { owner: string; at: string }>; kept: Record<string, string>; n: number
}
export const goodDesk = (d: any): d is Desk => !!d && ['staff', 'log', 'groups', 'voices', 'recounts', 'budget', 'costs'].every((k) => Array.isArray(d[k])) && ['goals', 'why', 'months', 'ready', 'kept'].every((k) => d[k] && typeof d[k] === 'object')
export function seedDesk(at: (day: number, h: number, m?: number) => string): Desk {
  const g = (id: string, woreda: string, name: string, last: number | null, next: number | null): Group => ({ id, woreda, name, last: last === null ? null : at(last, 10), next: next === null ? null : at(next, 10) })
  const v = (n: number, woreda: string, by: string, kind: Kind, way: string, text: string, day: number, answer = '', answered: number | null = null, told: number | null = null): Voice => ({ id: 'V-' + n, woreda, by, kind, way, text, at: at(day, 15, n * 7), answer, answeredAt: answered === null ? null : at(answered, 9, 30), toldAt: told === null ? null : at(told, 16, 10) })
  return {
    staff: [{ id: 'selam', name: 'Selam H.', role: 'finance', active: true }], log: [],
    groups: [
      g('g1', 'Dubti', 'Elders and clan leaders', -31, 3), g('g2', 'Dubti', 'Youth Advisory Group', -9, null), g('g3', 'Dubti', 'Mothers and caregivers', -18, 2),
      g('g4', 'Asayita', 'Elders and clan leaders', -14, null), g('g5', 'Asayita', 'Youth Advisory Group', -5, 9), g('g6', 'Asayita', 'Religious leaders', -14, null),
      g('g7', 'Afambo', 'Elders and clan leaders', null, null), g('g8', 'Afambo', 'Youth Advisory Group', -11, 4), g('g9', 'Afambo', 'Mothers and caregivers', -6, null),
    ],
    voices: [
      v(1, 'Asayita', 'ali', 'Suggestion', 'In a session', 'The school club would like to meet twice a month.', -24, 'Agreed from January. Ali will plan the second meeting.', -21, -19),
      v(2, 'Dubti', 'hawa', 'Suggestion', 'In a session', 'Please do not plan a dialogue on market day. Many people come late.', -7),
      v(3, 'Afambo', 'kedija', 'Question', 'From a group leader', 'The elders ask who reads the numbers we collect.', -4),
      v(4, 'Dubti', 'hawa', 'Thanks', 'In a session', 'Mothers say the talk about health was clear and useful.', -17, 'Thank you. We will use the same speaker again.', -15, -12),
      v(5, 'Afambo', 'kedija', 'Concern', 'In a session', 'The way to site 2 is long in the heat. Older people cannot come.', -9, 'We will look for a place closer to the village and tell you before the next session.', -6),
    ],
    goals: { '1.1': 150, '1.2': 160, '2.1': 40 }, why: {},
    recounts: [{ session: 'S-01', reported: 34, found: 34, note: '', by: 'dawit', at: at(-30, 11) }, { session: 'S-06', reported: 45, found: 42, note: 'Three lines on the sheet were counted twice.', by: 'dawit', at: at(-16, 11) }],
    budget: [{ id: 'sessions', name: 'Community sessions', plan: 125000, other: 0, why: '' }, { id: 'travel', name: 'Travel to sites', plan: 60000, other: 61500, why: '' }, { id: 'phones', name: 'Phones and airtime', plan: 24000, other: 19800, why: '' }, { id: 'print', name: 'Printing and materials', plan: 18000, other: 9900, why: '' }],
    costs: [9200, 7400, 9650, 12300, 9100, 7900, 9400, 11800, 7650, 9300, 8100, 9000].map((amount, i) => ({ session: 'S-' + String(i + 1).padStart(2, '0'), amount, paper: ![6, 10, 11].includes(i) })),
    months: { kedija: { text: 'All sessions in Afambo took place. The way to site 2 is hard for older people, a closer place would help.', at: at(-2, 14, 20) } },
    ready: {}, kept: {}, n: 5,
  }
}
