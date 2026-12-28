// The whole organisation: regions, staff, who may give work to whom, tasks, and work that waits for a signal.
// Everything here is kept by the website only. The phone app never sees these jobs or tasks.
import * as S from './store'
import type { Person, Role } from './store'

// ---- regions. alignAfrica names these on its own website. The work, the offices and the numbers here are samples.
/** One kind of work in a region. `counts` means: when it is done, write how many people came. */
export interface Kind { id: string; name: string; counts: boolean; steps: string[] }
export interface Region { id: string; office: string; at: [number, number]; focus: string; differ: string; speaks: string; districts: string[]; kinds: Kind[] }
const k = (id: string, name: string, counts: boolean, ...steps: string[]): Kind => ({ id, name, counts, steps })
const TWO = ['Sample district 1', 'Sample district 2']
export const REGIONS: Region[] = [
  { id: 'Afar', office: 'Semera', at: [41, 11.79], focus: 'Ending child marriage and female genital mutilation', differ: 'Sessions with the community. Each number is checked by a second person and goes into the partner report.', speaks: 'Afar, Amharic', districts: ['Dubti', 'Asayita', 'Afambo'],
    kinds: [k('visit', 'Visit community leaders', true, 'Agree the day with the leaders', 'Meet them', 'Write down what they asked'), k('prepare', 'Prepare a session', false, 'Check that the place is open', 'Tell the group the day', 'Pack the attendance sheet'), k('follow', 'Follow up with a school club', true, 'Agree the hour with the teachers', 'Meet the club')] },
  { id: 'Amhara', office: 'Bahir Dar', at: [37.39, 11.6], focus: 'Keeping girls in school', differ: 'Work with schools. It follows the school year, so nothing is planned in the holidays.', speaks: 'Amharic', districts: TWO,
    kinds: [k('school', 'Visit a school', true, 'Agree the day with the director', 'Meet the girls club', 'Bring the attendance summary'), k('parents', 'Meet the parents', true, 'Invite the parents committee', 'Hold the meeting'), k('kits', 'Bring school materials', false, 'Count what is needed', 'Deliver', 'Get the signature of the school')] },
  { id: 'Gambella', office: 'Gambella town', at: [34.59, 8.25], focus: 'Health and nutrition of mothers and children', differ: 'Several languages in one meeting. Plan a second speaker for each session.', speaks: 'Nuer, Anuak, Amharic', districts: TWO,
    kinds: [k('health', 'Health talk with mothers', true, 'Find a second speaker', 'Hold the talk', 'Write down the questions'), k('kitchen', 'Cooking demonstration', true, 'Buy the food', 'Prepare the place', 'Show and cook together'), k('stock', 'Check the supplies', false, 'Count the store', 'Write what is missing')] },
  { id: 'Benishangul Gumuz', office: 'Assosa', at: [34.53, 10.07], focus: 'Clean water and farming in a changing climate', differ: 'Work at water points and on farms. A committee in the village looks after each water point.', speaks: 'Berta, Gumuz, Amharic', districts: TWO,
    kinds: [k('water', 'Check a water point', false, 'Test the pump', 'Look at the drain', 'Talk with the committee'), k('committee', 'Train a water committee', true, 'Agree the day', 'Hold the training'), k('farm', 'Farmer group meeting', true, 'Agree the place', 'Hold the meeting')] },
  { id: 'Harari', office: 'Harar', at: [42.13, 9.31], focus: 'Skills and income for young people', differ: 'Work in town, with training places and small businesses.', speaks: 'Harari, Afaan Oromo, Amharic', districts: TWO,
    kinds: [k('skills', 'Skills training', true, 'Agree with the trainer', 'Invite the young people', 'Hold the training'), k('business', 'Visit a small business', false, 'Look at the records together', 'Agree the next step'), k('savings', 'Savings group meeting', true, 'Agree the day', 'Hold the meeting')] },
]
export const HEAD = 'Head office'
export const OTHER: Kind = k('other', 'Something else', false)
/** What the lead of a region added to it. */
const grown = (r: Region): Region => { const m = S.desk?.work?.more?.[r.id]; return m ? { ...r, districts: [...r.districts, ...m.districts], kinds: [...r.kinds, ...m.kinds] } : r }
export const regionOf = (id: string) => { const r = REGIONS.find((x) => x.id === id); return r && grown(r) }
export const kindOf = (region: string, id: string) => regionOf(region)?.kinds.find((x) => x.id === id) ?? OTHER

// ---- staff. The titles follow the list of staff on alignafrica.org, with a lead for each region added. The people are made up.
const P = (id: string, name: string, role: Role, boss: string, region = '', district = ''): Person => ({ id, name, role, active: true, boss, region, district })
export const seedStaff = (): Person[] => [
  P('meron', 'Meron A.', 'exec', ''), P('selamawit', 'Selamawit D.', 'board', ''),
  P('bekele', 'Bekele N.', 'manager', 'tesfaye'), P('hanna', 'Hanna L.', 'merl', 'tesfaye'), P('rahel', 'Rahel Z.', 'gesi', 'tesfaye'),
  P('yared', 'Yared S.', 'finlead', 'meron'), P('liya', 'Liya F.', 'comms', 'meron'), P('biruk', 'Biruk M.', 'hr', 'meron'), P('genet', 'Genet H.', 'logistics', 'meron'),
  P('fatuma', 'Fatuma H.', 'project', 'mahlet', 'Afar'), P('musa', 'Musa E.', 'project', 'mahlet', 'Afar'),
  P('tigist', 'Tigist W.', 'area', 'bekele', 'Amhara'), P('getachew', 'Getachew L.', 'project', 'tigist', 'Amhara'), P('almaz', 'Almaz Y.', 'worker', 'getachew', 'Amhara', TWO[0]), P('dereje', 'Dereje F.', 'worker', 'getachew', 'Amhara', TWO[1]),
  P('obang', 'Obang O.', 'area', 'bekele', 'Gambella'), P('nyakim', 'Nyakim G.', 'project', 'obang', 'Gambella'), P('ajulu', 'Ajulu C.', 'worker', 'nyakim', 'Gambella', TWO[0]), P('gatluak', 'Gatluak T.', 'worker', 'nyakim', 'Gambella', TWO[1]),
  P('amina', 'Amina B.', 'area', 'bekele', 'Benishangul Gumuz'), P('taye', 'Taye R.', 'project', 'amina', 'Benishangul Gumuz'), P('zeineb', 'Zeineb I.', 'worker', 'taye', 'Benishangul Gumuz', TWO[0]), P('bashir', 'Bashir N.', 'worker', 'taye', 'Benishangul Gumuz', TWO[1]),
  P('ramla', 'Ramla Y.', 'area', 'bekele', 'Harari'), P('fuad', 'Fuad S.', 'project', 'ramla', 'Harari'), P('iftu', 'Iftu A.', 'worker', 'fuad', 'Harari', TWO[0]), P('henok', 'Henok M.', 'worker', 'fuad', 'Harari', TWO[1]),
]
/** The people of the shared record have no place and no lead in it, so both are kept here. */
const BOSS: Record<string, string> = { tesfaye: 'meron', nahom: 'meron', sara: 'bekele', mahlet: 'tesfaye', dawit: 'hanna', selam: 'mahlet', hawa: 'mahlet', ali: 'mahlet', kedija: 'mahlet' }
/** Work that always belongs to the Afar pilot in this demo. */
const PILOT: Role[] = ['officer', 'coordinator', 'reviewer', 'finance']
export const REGIONAL: Role[] = ['area', 'project', 'worker']
export const LEADS: Role[] = ['exec', 'director', 'manager', 'merl', 'area', 'coordinator', 'project']

// ---- the edge of what a person sees
export interface Scope { region: string; district: string }
/** An empty region means the whole organisation, an empty district the whole region. */
export function scopeOf(p: Person): Scope {
  if (p.role === 'officer') return { region: 'Afar', district: S.db.sessions.find((s) => s.officer === p.id)?.woreda ?? S.desk.org.area[p.id] ?? '' }
  if (PILOT.includes(p.role)) return { region: 'Afar', district: '' }
  if (REGIONAL.includes(p.role)) return { region: p.region || S.desk.org.area[p.id] || 'Afar', district: p.district ?? '' }
  return { region: '', district: '' }
}
export const sees = (p: Person, region: string, district = '') => { const a = scopeOf(p); return !a.region || (a.region === region && (!a.district || !district || a.district === district)) }
export const regionsOf = (p: Person) => REGIONS.filter((r) => sees(p, r.id)).map(grown)
export const leadOf = (region: string) => S.everyone().find((p) => p.active && (region === 'Afar' ? p.role === 'coordinator' : p.role === 'area' && scopeOf(p).region === region))
export const bossOf = (p: Person): Person | undefined => {
  if (['exec', 'board'].includes(p.role)) return undefined
  const all = S.everyone(), named = all.find((x) => x.id === (p.boss || BOSS[p.id]) && x.id !== p.id), a = scopeOf(p).region, lead = a ? leadOf(a) : undefined
  return named ?? (lead && lead.id !== p.id ? lead : all.find((x) => x.role === 'director' && x.active && x.id !== p.id) ?? all.find((x) => x.role === 'exec' && x.id !== p.id))
}
export const under = (top: Person, p: Person) => { let x = bossOf(p); for (let i = 0; x && i < 8; i++) { if (x.id === top.id) return true; x = bossOf(x) } return false }
/** The people a person may read about: everybody, or everybody in the same place. */
export const staffFor = (p: Person) => S.everyone().filter((x) => { const a = scopeOf(x); return p.id === x.id || (scopeOf(p).region ? a.region === scopeOf(p).region : true) })
/** Work goes down the line, never sideways. The executive director can give work to everybody except the board. */
export const mayGive = (by: Person, to: Person) => to.active && !S.gone(to.id) && to.role !== 'board' && by.role !== 'board' && (by.id === to.id || by.role === 'exec' || under(by, to))
export const teamOf = (by: Person) => S.everyone().filter((p) => p.id !== by.id && mayGive(by, p))

// ---- tasks
export type State = 'todo' | 'doing' | 'stuck' | 'done' | 'closed' | 'stopped'
export const STATE: Record<State, string> = { todo: 'Not started', doing: 'Started', stuck: 'Needs help', done: 'Waits for a check', closed: 'Finished', stopped: 'Taken back' }
export interface TLine { by: string; kind: 'given' | 'start' | 'stuck' | 'done' | 'good' | 'back' | 'moved' | 'stopped'; text: string; at: string }
export interface Task { id: string; text: string; kind: string; region: string; district: string; who: string; by: string; at: string; due: string; urgent: boolean; state: State; steps: { text: string; done: boolean }[]; people: number | null; story: TLine[]; did?: boolean }
export interface New { text: string; kind: string; who: string; due: Date; urgent?: boolean; steps?: string[]; did?: { people: number | null; district: string } }
export type Do = 'start' | 'stuck' | 'done' | 'good' | 'back' | 'stopped' | 'tick'
interface Held { by: string; at: string; task?: Omit<New, 'due'> & { due: string }; id?: string; act?: Do; note?: string; n?: number | null }
export const BLOCKS = ['decide', 'give', 'regions', 'follow', 'people', 'report', 'money'] as const
export type Block = (typeof BLOCKS)[number]
export interface WorkData { tasks: Task[]; out: Held[]; look: Record<string, { show: Block[]; regions: string[] }>; step: Record<string, { why: string; until: string }>; n: number; more?: Record<string, { districts: string[]; kinds: Kind[] }> }

const t = () => S.iso(S.now()), late = (d: string) => S.daysBetween(S.when(d), S.now()) > 0
export const w = () => S.desk.work
export const isOpen = (x: Task) => ['todo', 'doing', 'stuck'].includes(x.state)
export const isLate = (x: Task) => isOpen(x) && late(x.due)
export const whenOf = (x: Task) => { const n = S.daysBetween(S.now(), S.when(x.due)); return n < 0 ? 'late' : n === 0 ? 'today' : 'soon' }
const nameOf = (id: string) => S.personName(id)
const person = (id: string) => S.everyone().find((p) => p.id === id)

export function seedWork(at: (day: number, h: number, m?: number) => string): WorkData {
  let n = 0
  const T = (text: string, region: string, kind: string, who: string, by: string, given: number, due: number, state: State, more: Partial<Task> = {}, last = ''): Task => {
    const x: Task = { id: 'T-' + ++n, text, kind, region, district: '', who, by, at: at(given, 9, n), due: at(due, 0), urgent: false, state, steps: kindOf(region, kind).steps.map((s) => ({ text: s, done: ['done', 'closed'].includes(state) })), people: null, story: [{ by, kind: 'given', text: '', at: at(given, 9, n) }], ...more }
    if (state !== 'todo') x.story.push({ by: who, kind: 'start', text: '', at: at(given + 1, 8, n) })
    if (state === 'stuck') x.story.push({ by: who, kind: 'stuck', text: last, at: at(-1, 15, n) })
    if (state === 'done' || state === 'closed') x.story.push({ by: who, kind: 'done', text: last, at: at(-1, 14, n) })
    if (state === 'closed') x.story.push({ by, kind: 'good', text: '', at: at(-1, 16, n) })
    return x
  }
  return { out: [], look: {}, step: {}, n: 27, tasks: [
    T('Agree a closer meeting place with the elders of site 2', 'Afar', 'visit', 'fatuma', 'mahlet', -5, 2, 'doing', { district: 'Afambo' }),
    T('Get the next school club in Asayita ready', 'Afar', 'prepare', 'ali', 'mahlet', -2, 4, 'todo', { district: 'Asayita' }),
    T('Find a car for the visits in Dubti', 'Afar', 'other', 'musa', 'mahlet', -6, -1, 'stuck', { district: 'Dubti' }, 'The office car is in repair until Friday. We need another one.'),
    T('Meet the girls club after the exams', 'Amhara', 'school', 'almaz', 'getachew', -7, 3, 'doing', { district: TWO[0] }),
    T('Bring exercise books to the second school', 'Amhara', 'kits', 'dereje', 'getachew', -8, -2, 'doing', { district: TWO[1] }),
    T('Hold the parents meeting', 'Amhara', 'parents', 'almaz', 'getachew', -12, -4, 'closed', { district: TWO[0], people: 46 }, '46 people came.'),
    T('Health talk with mothers about the first food of a baby', 'Gambella', 'health', 'ajulu', 'nyakim', -6, 0, 'done', { district: TWO[0], people: 38 }, '38 people came.'),
    T('Cooking demonstration at the health post', 'Gambella', 'kitchen', 'gatluak', 'nyakim', -9, -3, 'stuck', { district: TWO[1] }, 'There is no second speaker for the Nuer group.'),
    T('Count the store before the new supplies come', 'Gambella', 'stock', 'nyakim', 'obang', -3, 5, 'todo'),
    T('Test the pump at the market', 'Benishangul Gumuz', 'water', 'zeineb', 'taye', -4, 1, 'doing', { district: TWO[0] }),
    T('Train the new water committee', 'Benishangul Gumuz', 'committee', 'bashir', 'taye', -10, -2, 'closed', { district: TWO[1], people: 14 }, '14 people came.'),
    T('Write how many water points work', 'Benishangul Gumuz', 'other', 'taye', 'amina', -3, 6, 'todo'),
    T('Tailoring training, second week', 'Harari', 'skills', 'iftu', 'fuad', -6, 2, 'doing', { district: TWO[0] }),
    T('Look at the records of two small shops', 'Harari', 'business', 'henok', 'fuad', -9, -1, 'doing', { district: TWO[1] }),
    T('Send the plan of the region for the next quarter', 'Gambella', 'other', 'obang', 'bekele', -5, 1, 'doing', { urgent: true }),
    T('Send the plan of the region for the next quarter', 'Harari', 'other', 'ramla', 'bekele', -5, 1, 'done', { urgent: true }, 'The plan is in the shared folder.'),
    T('Check that all regions count people in the same way', '', 'other', 'hanna', 'tesfaye', -8, 7, 'doing'),
    T('Show me who has no safeguarding training yet', '', 'other', 'biruk', 'meron', -4, 3, 'todo'),
    T('Read the spending of all regions before the quarter ends', '', 'other', 'yared', 'meron', -3, 5, 'todo'),
    T('Write a short story about the school clubs, without names', '', 'other', 'liya', 'meron', -5, 4, 'doing'),
    T('Look at how often women speak in the sessions', '', 'other', 'rahel', 'tesfaye', -6, 6, 'doing'),
    T('Find a second car for Afar this week', '', 'other', 'genet', 'meron', -1, 1, 'todo', { urgent: true }),
    T('Test the pump beside the school', 'Benishangul Gumuz', 'water', 'bashir', 'taye', -2, 3, 'todo', { district: TWO[1] }),
    T('Send the plan of the region for the next quarter', 'Benishangul Gumuz', 'other', 'amina', 'bekele', -5, 1, 'doing', { urgent: true }),
    T('Agree the school visits of the next month', 'Amhara', 'other', 'getachew', 'tigist', -2, 5, 'todo'),
    T('Invite the mothers to the next talk', 'Gambella', 'other', 'ajulu', 'nyakim', -1, 4, 'todo', { district: TWO[0] }),
    T('Find a place for the second training', 'Harari', 'other', 'fuad', 'ramla', -3, 4, 'doing'),
  ] }
}

// ---- reading
/** A person sees the tasks they do, gave, or that lie in the place they lead. */
export const taskSeen = (p: Person, x: Task) => x.who === p.id || x.by === p.id || (LEADS.includes(p.role) || p.role === 'admin' ? sees(p, x.region, x.district) && (!!x.region || !scopeOf(p).region) : false)
export const tasksFor = (p: Person) => w().tasks.filter((x) => taskSeen(p, x)).map((x) => ({ ...x, held: w().out.some((o) => o.id === x.id && o.by === p.id) }))
export const heldBy = (p: Person) => w().out.filter((o) => o.by === p.id)
export const openOf = (id: string) => w().tasks.filter((x) => x.who === id && isOpen(x))
/** Lead of the task: who gave it, or somebody above the person who does it. Never the person who does it. */
export const mayCheck = (p: Person, x: Task) => p.id !== x.who && p.role !== 'board' && (p.id === x.by || p.role === 'exec' || (person(x.who) ? under(p, person(x.who)!) : false))
export function stateOf(region: string) {
  const l = w().tasks.filter((x) => x.region === region), open = l.filter(isOpen)
  return { open: open.length, late: open.filter(isLate).length, stuck: open.filter((x) => x.state === 'stuck').length, check: l.filter((x) => x.state === 'done').length, people: l.filter((x) => x.state === 'closed').reduce((n, x) => n + (x.people ?? 0), 0) }
}

// ---- writing. The rules are the same with and without a signal. Without one they run when the signal returns.
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false
export const badTask = (by: Person, x: New): string | null => {
  const to = person(x.who)
  if (x.did && to) {
    const a = scopeOf(to), n = x.did.people, ago = S.daysBetween(x.due, S.now())
    if (!mayTell(by) || to.id !== by.id) return 'You can write down your own work only.'
    if (isNaN(+x.due) || ago < 0 || ago > 60) return 'Choose a day in the last 60 days.'
    if (kindOf(a.region, x.kind).counts ? n === null || !Number.isInteger(n) || n < 1 || n > 2000 : n !== null) return 'Write how many people came.'
    if (x.did.district && !regionOf(a.region)?.districts.includes(x.did.district)) return 'Choose the district.'
    return x.text.trim().length < 6 ? 'Write what you did.' : S.hasContact(x.text) ? S.NO_CONTACT : null
  }
  return x.text.trim().length < 6 ? 'Write what must be done.' : S.hasContact([x.text, ...(x.steps ?? [])].join(' ')) ? S.NO_CONTACT : !to ? 'Choose who will do it.' : !mayGive(by, to) ? 'You can give work to your own team only.' : isNaN(+x.due) || S.daysBetween(S.now(), x.due) < 0 ? 'Choose a day from today on.' : null
}
/** Work that nobody planned still counts, after the lead checked it. A mobilizer writes sessions instead, and the top person has nobody who could check. */
export const mayTell = (p: Person) => p.role !== 'officer' && p.role !== 'board' && !!bossOf(p)
const make = (by: Person, x: New, at: string) => {
  const to = person(x.who)!, a = scopeOf(to), own = by.id === to.id
  if (x.did) {
    const boss = bossOf(by)!, say = x.did.people ? `${x.did.people} people came.` : ''
    w().tasks.push({ id: 'T-' + ++w().n, text: x.text.trim().slice(0, 160), kind: x.kind, region: a.region, district: a.district || x.did.district, who: by.id, by: by.id, at, due: S.iso(x.due), urgent: false, state: 'done', steps: [], people: x.did.people, story: [{ by: by.id, kind: 'done', text: say, at }], did: true })
    S.log(by, 'Wrote down finished work', ''); S.notify(boss.id, 'A task waits for your check', x.text.trim(), ''); return
  }
  w().tasks.push({ id: 'T-' + ++w().n, text: x.text.trim().slice(0, 160), kind: x.kind, region: a.region, district: a.district, who: to.id, by: by.id, at, due: S.iso(x.due), urgent: !!x.urgent, state: 'todo', steps: (x.steps ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 8).map((text) => ({ text: text.slice(0, 120), done: false })), people: null, story: [{ by: by.id, kind: 'given', text: '', at }] })
  S.log(by, own ? 'Wrote a task for themselves' : `Gave a task to ${to.name}`, '')
  if (!own) S.notify(to.id, 'New task for you', `${x.text.trim()}. Until ${S.short(x.due)}.`, '')
}
const apply = (by: Person, id: string, act: Do, note: string, n: number | null, at: string): string | null => {
  const x = w().tasks.find((y) => y.id === id), mine = x?.who === by.id, say = note.trim(), add = (kind: TLine['kind'], text = '') => { x!.story.push({ by: by.id, kind, text, at }) }
  if (!x || !taskSeen(by, x)) return 'This task is not here any more.'
  if (S.hasContact(say)) return S.NO_CONTACT
  if (['closed', 'stopped'].includes(x.state)) return 'This task is already finished.'
  if (['start', 'stuck', 'done', 'tick'].includes(act)) {
    if (!mine) return 'Only the person who does the task can change this.'
    if (x.state === 'done') return 'This task waits for a check.'
    if (act === 'tick') { const s = x.steps[n ?? -1]; if (!s) return 'This step is not here any more.'; s.done = !s.done; if (x.state === 'todo') { x.state = 'doing'; add('start') } return null }
    if (act === 'start') { if (x.state === 'doing') return 'This task is already started.'; x.state = 'doing'; add('start'); return null }
    if (act === 'stuck') { if (say.length < 5) return 'Write what you need.'; x.state = 'stuck'; add('stuck', say); const to = x.by === by.id ? bossOf(by)?.id : x.by; if (to) S.notify(to, 'A task needs help', `${by.name}: ${say}`, ''); return null }
    if (kindOf(x.region, x.kind).counts) { if (n === null || !Number.isInteger(n) || n < 1 || n > 2000) return 'Write how many people came.'; x.people = n }
    if (x.steps.some((s) => !s.done)) return 'Tick every step first, or say that you need help.'
    add('done', say || (x.people ? `${x.people} people came.` : ''))
    if (x.by === by.id && !kindOf(x.region, x.kind).counts) { x.state = 'closed'; return null }
    x.state = 'done'; const to = x.by === by.id ? bossOf(by)?.id : x.by; if (to) S.notify(to, 'A task waits for your check', x.text, ''); return null
  }
  if (!mayCheck(by, x)) return mine ? 'Somebody else must check your work.' : 'Only the person who gave the task can do this.'
  if (act === 'stopped') { if (say.length < 5) return 'Write the reason.'; x.state = 'stopped'; add('stopped', say); S.notify(x.who, 'A task is taken back', x.text, ''); S.log(by, `Took back a task of ${nameOf(x.who)}`, ''); return null }
  if (x.state !== 'done') return 'This task is not finished yet.'
  if (act === 'back') { if (say.length < 5) return 'Write what is missing.'; x.state = 'doing'; if (x.did) { x.did = false; x.due = S.iso(S.addDays(S.now(), 2)) } add('back', say); S.notify(x.who, 'A task came back to you', say, ''); return null }
  x.state = 'closed'; add('good', say); S.notify(x.who, 'Your task is finished', x.text, ''); S.log(by, `Checked a task of ${nameOf(x.who)}`, ''); return null
}
/** Give one task to one person, or the same task to several. Says how many people got it only if all of them may. */
export const give = (by: Person, x: New, whos: string[] = [x.who]) => S.change(() => {
  if (!whos.length) return 'Choose who will do it.'
  for (const who of whos) { const no = badTask(by, { ...x, who }); if (no) return no }
  for (const who of whos) if (online()) make(by, { ...x, who }, t()); else w().out.push({ by: by.id, at: t(), task: { ...x, who, due: S.iso(x.due) } })
})
export const act = (by: Person, id: string, a: Do, note = '', n: number | null = null) => S.change(() => {
  if (online()) return apply(by, id, a, note, n, t())
  // Try the rule on a copy first, so the person hears a "no" now and not days later.
  const keep = JSON.stringify([w(), S.desk.log, S.desk.alerts, S.db.notices, S.db.log]); for (const o of w().out.filter((q) => q.by === by.id && q.id)) apply(by, o.id!, o.act!, o.note ?? '', o.n ?? null, o.at)
  const no = apply(by, id, a, note, n, t()), [old, l, al, no2, dl] = JSON.parse(keep); S.desk.work = old; S.desk.log = l; S.desk.alerts = al; S.db.notices = no2; S.db.log = dl
  if (no) return no
  w().out.push({ by: by.id, at: t(), id, act: a, note, n })
})
/** The task as this person left it on the device, before it was sent. */
export function mineNow(p: Person, id: string): Task | undefined {
  const x = w().tasks.find((y) => y.id === id); if (!x || !taskSeen(p, x)) return undefined
  const y: Task = JSON.parse(JSON.stringify(x)); for (const o of heldBy(p).filter((q) => q.id === id)) {
    if (o.act === 'tick') { const s = y.steps[o.n ?? -1]; if (s) s.done = !s.done; if (y.state === 'todo') y.state = 'doing' } else y.state = ({ start: 'doing', stuck: 'stuck', done: 'done', good: 'closed', back: 'doing', stopped: 'stopped' } as const)[o.act!]
    if (o.act === 'done' && o.n) y.people = o.n
  } return y
}
/** The signal is back: do everything that waited, in the order it was done. What does not fit any more is told, never lost in silence. */
export const sendHeld = () => w().out.length ? S.change(() => {
  const l = w().out; w().out = []
  for (const o of l) { const by = person(o.by); if (!by) continue; const x = o.task && { ...o.task, due: new Date(o.task.due) }, no = x ? (!x.did && S.daysBetween(S.now(), x.due) < 0 ? null : badTask(by, x)) : apply(by, o.id!, o.act!, o.note ?? '', o.n ?? null, o.at); if (x && !no) make(by, x, o.at); if (no) S.notify(by.id, 'Something could not be sent', `${x ? x.text : w().tasks.find((y) => y.id === o.id)?.text ?? 'A task'}. ${no}`, '') }
}) : null
export const moveTask = (by: Person, id: string, who: string, due: Date) => S.change(() => {
  const x = w().tasks.find((y) => y.id === id), to = person(who)
  if (!x || !isOpen(x)) return 'This task is already finished.'
  if (!mayCheck(by, x)) return 'Only the person who gave the task can do this.'
  if (!to || !mayGive(by, to)) return 'You can give work to your own team only.'
  if (isNaN(+due) || S.daysBetween(S.now(), due) < 0) return 'Choose a day from today on.'
  const old = x.who, a = scopeOf(to); if (old !== who && a.region !== x.region && x.region) return 'This person works in another region.'
  if (old !== who) { x.who = who; if (a.district) x.district = a.district; if (!x.region) x.region = a.region; S.notify(old, 'A task is taken back', x.text, ''); S.notify(who, 'New task for you', `${x.text}. Until ${S.short(due)}.`, '') } else S.notify(who, 'A task has a new day', `${x.text}. Until ${S.short(due)}.`, '')
  x.due = S.iso(due); if (x.state === 'stuck' || old !== who) x.state = old === who ? 'doing' : 'todo'
  x.story.push({ by: by.id, kind: 'moved', text: `${to.name}, until ${S.short(due)}`, at: t() }); S.log(by, `Moved a task to ${to.name}`, '')
})

// ---- what a region is made of
/** The lead of a region knows its places and its work best. The executive director may add them too. */
export const mayShape = (p: Person, region: string) => p.role === 'exec' || leadOf(region)?.id === p.id
const more = (region: string) => ((w().more ??= {})[region] ??= { districts: [], kinds: [] })
const badName = (by: Person, region: string, name: string, l: string[]) => !regionOf(region) ? 'Choose the region.' : !mayShape(by, region) ? 'Only the lead of the region can add this.' : name.trim().length < 3 ? 'Write a name.' : S.hasContact(name) ? S.NO_CONTACT : l.some((x) => x.toLowerCase() === name.trim().toLowerCase()) ? 'This name is already in the list.' : null
export const addDistrict = (by: Person, region: string, name: string) => S.change(() => { const no = badName(by, region, name, regionOf(region)?.districts ?? []); if (no) return no; more(region).districts.push(name.trim().slice(0, 40)); S.log(by, `Added the district ${name.trim()}, ${region}`, '') })
export const addKind = (by: Person, region: string, name: string, counts: boolean, steps: string[]) => S.change(() => {
  const no = badName(by, region, name, regionOf(region)?.kinds.map((x) => x.name) ?? []), l = steps.map((s) => s.trim().slice(0, 120)).filter(Boolean).slice(0, 8); if (no) return no
  if (!l.length) return 'Write at least one step.'
  if (S.hasContact(l.join(' '))) return S.NO_CONTACT
  more(region).kinds.push({ id: 'k' + ++w().n, name: name.trim().slice(0, 60), counts, steps: l }); S.log(by, `Added the work ${name.trim()}, ${region}`, '')
})

// ---- the executive office
/** Reading is always open. Doing the work of another desk needs a reason, ends after an hour, and stands in the activity list. */
export const STEP = 60
export const steppedIn = (p: Person | null) => { const x = p && S.desk?.work?.step[p.id]; return !!x && S.when(x.until) > S.now() }
export const stepIn = (by: Person, why: string) => S.change(() => {
  if (by.role !== 'exec') return 'Only the executive director can step in.'
  if (why.trim().length < 8) return 'Write why, in one sentence.'
  if (S.hasContact(why)) return S.NO_CONTACT
  w().step[by.id] = { why: why.trim().slice(0, 200), until: S.iso(new Date(S.now().getTime() + STEP * 6e4)) }; S.log(by, `Stepped in for other desks: ${why.trim().slice(0, 120)}`, '')
})
export const stepOut = (by: Person) => S.change(() => { if (w().step[by.id]) { delete w().step[by.id]; S.log(by, 'Stepped out again', '') } })
export const lookOf = (p: Person) => { const x = w().look[p.id]; return { show: (x?.show ?? [...BLOCKS]).filter((b) => BLOCKS.includes(b)), regions: (x?.regions ?? []).filter((r) => regionOf(r)) } }
export const setLook = (by: Person, show: Block[], regions: string[]) => S.change(() => { if (!show.length) return 'Keep at least one part.'; w().look[by.id] = { show, regions } })
