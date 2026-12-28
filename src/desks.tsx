import { LockedCopy } from './bigger'
// The first page of every desk, and the tools that belong to one kind of work.
import { useState, type ReactNode } from 'react'
import * as S from './store'
import * as T from './tools'
import type { Tally } from './desk'
import * as W from './work'
import { MyPlace } from './workpages'
import { askAdd } from './adding'
import { Wheel } from './ground'
import { Num, WORD, Top, Dialog, Field, Bad, Icon, Due, run, toast, url, go, tr, many, day, longDay } from './ui'
import { AFAR, FIRST_WORDS } from './lang'
import amharic from './amharic.json'
import amharicDesk from './amharic-desk.json'
import amharicPanels from './amharic-panels.json'

export interface Tool { id: string; name: string; about: string; n?: (p: S.Person) => number }
const first = (p: S.Person) => p.name.split(' ')[0]

// ---- my day: one thing to start with, the rest in order, then every tool with what it is for
const PATH: [S.Role | 'partner', string][] = [['coordinator', 'Plans the session'], ['officer', 'Counts the people'], ['reviewer', 'Checks the number'], ['reporting', 'Writes the report'], ['director', 'Signs it'], ['partner', 'Reads it']]
function Path({ me }: { me: S.Person }) {
  const c = S.countOf, r = S.report(), left = S.daysLeft(), at: Record<string, [string, boolean]> = {
    coordinator: [c('planned') ? tr('{0} planned', c('planned')) : tr('Nothing new planned'), false], officer: [c('missing') + c('returned') ? tr('{0} to send', c('missing') + c('returned')) : tr('All sent'), c('missing') + c('returned') > 0],
    reviewer: [c('review') ? tr('{0} to check', c('review')) : tr('All checked'), c('review') > 0], reporting: [tr(!r ? 'Not started' : r.status === 'draft' ? 'Draft' : r.status === 'returned' ? 'Sent back' : 'Written'), !r || ['draft', 'returned'].includes(r.status)],
    director: [tr(r?.status === 'sent' ? 'Waits for the signature' : ['approved', 'shared'].includes(r?.status ?? '') ? 'Signed' : 'Not yet'), r?.status === 'sent'], partner: [r?.status === 'shared' ? tr('Shared') : left < 0 ? tr('Late') : tr('Due {0}', day(S.partner().deadline)), false] }
  return <><h2 className="sub">{tr('The way of a number')}</h2><ol className="path panel">{PATH.map(([k, t]) => { const p = S.db.people.filter((x) => x.role === k), on = k === me.role; return <li key={k} className={(on ? 'you' : '') + (at[k][1] ? ' busy' : '')}><b>{tr(t)}</b><span>{on ? tr('This is you') : k === 'partner' ? tr('The partner') : k === 'officer' ? tr('{0} mobilizers', p.length) : p[0]?.name}</span><em>{at[k][0]}</em></li> })}</ol></>
}
const waits = (p: S.Person): [string, string][] => {
  const l: [string, string][] = [], c = S.countOf, dawit = S.db.people.find((x) => x.role === 'reviewer')!.name, boss = S.db.people.find((x) => x.role === 'director')!.name, mine = S.db.sessions.filter((s) => s.officer === p.id && S.statusOf(s) === 'review').length, asked = S.desk.voices.filter((v) => v.by === p.id && !v.answeredAt).length, tell = S.desk.voices.filter((v) => T.voiceState(v) === 'tell').length
  if (p.role === 'officer') { if (mine) l.push([dawit, many('checks 1 of your sessions', 'checks {0} of your sessions', mine)]); if (asked) l.push([S.db.people.find((x) => x.role === 'coordinator')!.name, many('answers 1 question for you', 'answers {0} questions for you', asked)]) }
  if (['coordinator', 'reporting'].includes(p.role) && c('review')) l.push([dawit, many('checks 1 session', 'checks {0} sessions', c('review'))])
  if (p.role === 'coordinator' && tell) l.push([tr('The mobilizers'), many('bring 1 answer to the people', 'bring {0} answers to the people', tell)])
  if (p.role === 'reviewer') S.db.sessions.filter((s) => s.returned).forEach((s) => l.push([S.personName(s.officer), tr('answers your question about session {0}', S.num(s))]))
  if (p.role === 'reporting' && S.report()?.status === 'sent') l.push([boss, tr('reads your report')])
  return l
}
function Notes({ me }: { me: S.Person }) {
  const [v, set] = useState(''), l = T.notesOf(me), [bad, say] = useState('')
  return <section className="panel pad notes"><h2>{tr('My own notes')}</h2>{l.length > 0 && <ul>{l.map((n, i) => <li key={i}><label className="tick"><input type="checkbox" checked={n.done} onChange={() => T.tickNote(me, i)} /><span>{n.text}</span></label></li>)}</ul>}<form onSubmit={(e) => { e.preventDefault(); const no = T.addNote(me, v); if (no) return say(no); set(''); say('') }}><input value={v} maxLength={140} aria-label={tr('Write a note')} placeholder={tr('Write a note')} onChange={(e) => { set(e.target.value); say('') }} /><button className="icon" aria-label={tr('Add the note')}><Icon n="plus" /></button></form><Bad t={bad} />{l.some((n) => n.done) && <button className="link" onClick={() => T.clearNotes(me)}>{tr('Clear what is done')}</button>}<p className="fine">{tr('Only you see these notes.')}</p></section>
}
export function Home({ me, tools }: { me: S.Person; tools: Tool[] }) {
  const l = T.tasksOf(me), [a, ...rest] = l, [all, show] = useState(false), h = S.now().getHours(), own = me.role === 'officer' ? S.db.sessions.filter((s) => s.officer === me.id) : S.db.sessions, ok = own.filter((s) => s.approvedAt).length, w = waits(me), left = S.daysLeft(), phone = Object.values(S.db.phone).filter((q) => q.officer === me.id).length, some = all ? rest : rest.slice(0, 4), counted = own.filter((s) => s.approvedAt).reduce((n, s) => n + s.record!.total, 0)
  return <div className="home"><header className="hello"><p>{longDay(S.now())}</p><h1>{tr(h < 12 ? 'Good morning, {0}' : h < 18 ? 'Good afternoon, {0}' : 'Good evening, {0}', first(me))}</h1>{me.role !== 'board' && <button className="btn soft" onClick={askAdd}><Icon n="plus" />{tr('Add')}</button>}</header>
    <div className="homegrid"><div>
      {phone > 0 && <p className="hint"><Icon n="clock" />{many('1 update is safe on this phone. It will be sent when the signal returns.', '{0} updates are safe on this phone. They will be sent when the signal returns.', phone)}</p>}
      {a ? <section className="start"><p>{tr('Start here')} <Due w={a.when} /></p><h2>{tr(a.title)}</h2><p>{tr(a.why)}</p><a className="btn" href={url(a.page, a.id)}>{tr(a.link)}<Icon n="next" /></a></section> : <section className="start calm1"><h2>{tr('Everything is done')}</h2><p>{tr('Nothing waits for you now. New work shows here by itself.')}</p></section>}
      {rest.length > 0 && <section><h2 className="sub">{many('Then 1 more', 'Then {0} more', rest.length)}</h2><div className="panel todo1">{some.map((x, i) => <a key={i} href={url(x.page, x.id)}><Due w={x.when} /><span><b>{tr(x.title)}</b><span>{tr(x.why)}</span></span><Icon n="next" /></a>)}</div>{rest.length > 4 && <button className="link" onClick={() => show(!all)}>{all ? tr('Show fewer') : tr('Show all {0}', rest.length)}</button>}</section>}
    </div><aside>
      {!W.sees(me, 'Afar') ? <MyPlace me={me} /> : <section className="panel pad round"><Wheel list={own}><b>{ok}</b><span>{tr('of {0} approved', own.length)}</span></Wheel><p>{me.role === 'officer' ? tr('{0} people you counted are in the report', counted) : tr('{0} people are in the report', counted)}</p><p className="fine">{left < 0 ? tr('The partner report is late') : left === 0 ? tr('The partner report is due today') : many('The partner report is due tomorrow', 'The partner report is due in {0} days', left)}</p></section>}
      {w.length > 0 && <section className="panel pad with"><h2>{tr('With somebody else')}</h2><ul>{w.map(([n, t]) => <li key={n + t}><b>{n}</b> {t}</li>)}</ul></section>}<Notes me={me} /></aside></div>
    {W.sees(me, 'Afar') && <Path me={me} />}
    <h2 className="sub">{tr('Everything you can do')}</h2><div className="tiles">{tools.map((t) => { const n = t.n?.(me) ?? 0; return <a key={t.id} href={url(t.id)}><i><Icon n={t.id} /></i><b>{tr(t.name)}{n > 0 && <em>{n}</em>}</b><span>{tr(t.about)}</span></a> })}</div></div>
}

// ---- help in plain words
const WORDS: [string, string][] = [['Session', 'One meeting with the community. It can be a dialogue, a school club or a meeting with local leaders.'], ['Woreda', 'A district. We work in three: Dubti, Asayita and Afambo.'], ['Site', 'The place inside the woreda where people meet. It has a number, not an address.'], ['MERL officer', 'The person who checks if the numbers are right. The letters mean monitoring, evaluation, research and learning.'], ['Approved', 'A second person has checked the number. Only then it goes into the report.'], ['Target', 'How many people we hope to reach in this period.'], ['Partner', 'The organisation that pays for the work and reads the report.'], ['Attendance sheet', 'The paper list from the session. It stays in the office, because it has names.'], ['Safeguarding', 'Keeping people safe from harm. The focal person is the one to call.']]
const DOES: [S.Role, string][] = [['coordinator', 'Plans the sessions, answers the community and helps the mobilizers.'], ['officer', 'Meets the community, counts the people and writes down their questions.'], ['reviewer', 'Compares each number and approves it, or asks a question.'], ['finance', 'Follows the budget and collects the receipts.'], ['reporting', 'Writes the report for the partner from approved numbers.'], ['director', 'Reads the report and signs it, or sends it back.'], ['admin', 'Gives access and takes care of the safety rules.'], ['exec', 'Leads the whole organisation, reads everything, decides and gives work.'], ['board', 'Watches over the organisation. Reads the overview and the report.'], ['manager', 'Leads the regional coordinators.'], ['merl', 'Sets how we count and measure in every region.'], ['finlead', 'Looks after the money of all programmes.'], ['comms', 'Keeps the contact with partners and tells our story.'], ['gesi', 'Makes sure that women, girls and people with disabilities are heard.'], ['hr', 'Looks after staff, contracts and training.'], ['logistics', 'Cars, roads and supplies.'], ['area', 'Leads the work in one region.'], ['project', 'Runs the work in one region and helps the field workers.'], ['worker', 'Works with the community in one district.']]
export const Help = ({ me }: { me: S.Person }) => <><Top t={tr('Help in plain words')} lede={tr('Who does what, and what the words mean.')} />
  <div className="stop help1"><Icon n="safe" /><div><b>{tr('Is somebody in danger?')}</b><p>{tr('Do not write it in this system. Call the safeguarding focal person now.')}</p><p className="fine">{tr('alignAfrica adds the name and number before real use.')}</p></div></div>
  <h2 className="sub">{tr('Who does what')}</h2><div className="panel lines">{DOES.map(([r, t]) => <article key={r} className={r === me.role ? 'youline' : ''}><div><h2>{tr(S.ROLE[r])}</h2><p>{tr(t)}</p></div><span className="fact">{r === me.role ? tr('This is you') : S.everyone().filter((p) => p.role === r).map((p) => p.name).join(', ')}</span></article>)}</div>
  <h2 className="sub">{tr('What the words mean')}</h2><dl className="panel gloss">{WORDS.map(([a, b]) => <div key={a}><dt>{tr(a)}</dt><dd>{tr(b)}</dd></div>)}</dl></>

// ---- find anything
export function Find({ me, tools, close }: { me: S.Person; tools: Tool[]; close: () => void }) {
  const [q, set] = useState(''), k = q.trim().toLowerCase(), has = (...x: string[]) => k.length > 1 && x.some((y) => `${y} ${tr(y)}`.toLowerCase().includes(k)), page = (id: string) => tools.some((t) => t.id === id), sp = page('field') ? 'field' : page('sessions') ? 'sessions' : page('my') ? 'my' : ''
  const hits: [string, string, string, string][] = [...tools.filter((t) => !k || has(t.name, t.about)).map((t): [string, string, string, string] => [t.id, tr(t.name), tr(t.about), url(t.id)]),
    ...(sp ? S.db.sessions.filter((s) => (sp !== 'my' || s.officer === me.id) && has(S.titleOf(s), S.placeOf(s), S.personName(s.officer), S.num(s))).map((s): [string, string, string, string] => ['my', `${S.num(s)}, ${tr(S.titleOf(s))}`, `${tr('{0}, site {1}', s.woreda, s.site)}, ${tr(WORD[S.statusOf(s)])}`, url(sp, s.id)]) : []),
    ...(page('voices') ? S.desk.voices.filter((v) => (me.role !== 'officer' || v.by === me.id) && has(v.text, v.topic, v.group)).map((v): [string, string, string, string] => ['voices', v.text, `${tr(v.group)}, ${tr(v.woreda)}`, url('voices', v.id)]) : []),
    ...(page('answers') ? S.desk.book.filter((b) => has(b.q, b.a)).map((b): [string, string, string, string] => ['answers', tr(b.q), tr(b.a), url('answers')]) : [])]
  return <Dialog title={tr('Find')} close={close}><div className="find"><Icon n="search" /><input autoFocus type="text" enterKeyHint="search" autoComplete="off" value={q} aria-label={tr('Write a place, a name or a word')} placeholder={tr('Write a place, a name or a word')} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) { location.hash = hits[0][3]; close() } }} /></div><div className="hits" aria-live="polite">{hits.slice(0, 14).map(([i, a, b, h], n) => <a key={n} href={h} onClick={close}><Icon n={i} /><span><b>{a}</b><span>{b}</span></span></a>)}{!hits.length && <p className="none">{tr('Nothing found. Try a shorter word.')}</p>}</div></Dialog>
}

// ---- mobilizer: count by touch, and get ready
export function Count({ me }: { me: S.Person }) {
  const x = T.tallyOf(me), sum = T.tallySum(x), own = S.db.sessions.filter((s) => s.officer === me.id && ['missing', 'planned', 'returned'].includes(S.statusOf(s)) && !S.db.phone[s.id]), pick = own.find((s) => s.id === x.session) ?? own[0], [sure, ask] = useState(false)
  const add = (k: 'women' | 'girls' | 'men' | 'boys', n: number) => { T.count(me, k, n); try { navigator.vibrate?.(12) } catch { /* no vibration here */ } }
  return <><Top t={tr('Count people')} lede={tr('Touch once for each person who sits down. It works without signal.')} how={['Touch the big button once for each person.', 'One too many? Touch the minus under it.', 'Choose the session. The numbers go into the form by themselves.']} />
    <div className="tally">{([['women', 'Women'], ['girls', 'Girls'], ['men', 'Men'], ['boys', 'Boys']] as const).map(([k, t]) => <div key={k} className={'t-' + k}><button onClick={() => add(k, 1)} aria-label={tr('{0}, one more', t)}><b>{x[k as keyof Tally]}</b><span>{tr(t)}</span><Icon n="plus" /></button><button className="less" onClick={() => add(k, -1)} disabled={!x[k]} aria-label={tr('{0}, one less', t)}><Icon n="minus" /></button></div>)}</div>
    <div className="panel pad tallyend"><p className="figure"><b>{sum}</b><span>{tr('people, {0} women and girls', x.women + x.girls)}</span></p>{pick ? <div className="form"><Field label={tr('For which session?')}><select value={pick.id} onChange={(e) => T.tallyFor(me, e.target.value)}>{own.map((s) => <option key={s.id} value={s.id}>{S.num(s)}, {tr(S.titleOf(s))}, {tr('{0}, site {1}', s.woreda, s.site)}</option>)}</select></Field><div className="row"><button className="btn" disabled={!sum} onClick={() => { T.tallyFor(me, pick.id); go('my', pick.id) }}>{tr('Use these numbers')}<Icon n="next" /></button><button className="btn soft" disabled={!sum} onClick={() => ask(true)}>{tr('Start again')}</button></div></div> : <p>{tr('No session waits for numbers now.')}</p>}</div>
    {sure && <Dialog title={tr('Start again from zero?')} close={() => ask(false)}><div className="row"><button className="btn" onClick={() => { T.clearTally(me); ask(false) }}>{tr('Yes, start from zero')}</button><button className="btn soft" onClick={() => ask(false)}>{tr('Not now')}</button></div></Dialog>}</>
}
export function GetReady({ me, k, children }: { me: S.Person; k: string; children?: ReactNode }) {
  const l = S.desk.prep[k] ?? []
  return <section className="ready2"><h3>{tr('Before you go')} <span>{tr('{0} of {1}', l.length, T.PREP.length)}</span></h3>{children}{T.PREP.map((x) => <label key={x} className="tick"><input type="checkbox" checked={l.includes(x)} onChange={() => T.tick(me, k, x)} /><span>{tr(x)}</span></label>)}</section>
}

// ---- MERL officer: how good the numbers are
export function Quality() {
  const l = S.WOREDAS.map((w) => ({ w, ...T.quality(w) })), rows: [string, string, (x: (typeof l)[number]) => [number, number], boolean][] = [['Sent on time', 'Saved on the phone before the day it was due', (x) => [x.onTime, x.due], true], ['Right the first time', 'No question had to be asked', (x) => [x.sent - x.back, x.sent], true], ['Women and girls counted', 'The number of women and girls is filled in', (x) => [x.split, x.held], true], ['Paper says the same', 'The recount found the same number as the record', (x) => [x.match, x.recounts], false]]
  const weak = rows.flatMap(([t, , f]) => l.map((x) => ({ t, w: x.w, v: f(x) }))).filter((x) => x.v[1] && x.v[0] < x.v[1]).sort((a, b) => Number(b.v[1] > 2) - Number(a.v[1] > 2) || a.v[0] / a.v[1] - b.v[0] / b.v[1])
  return <><Top t={tr('Quality of the numbers')} lede={weak[0] ? tr('Look first at: {0}, {1}. {2} of {3} were good.', weak[0].t, weak[0].w, weak[0].v[0], weak[0].v[1]) : tr('Every number is good so far.')} how={['Each line is one kind of check, each column is one woreda.', 'A low number is not a fault of a person. Ask what made it hard.', 'Agree one action with the mobilizer and a day to look again.']}><a className="btn" href={url('actions')}>{tr('Agree an action')}</a></Top>
    <div className="panel scroll grid3 qual"><table><thead><tr><th>{tr('What we check')}</th>{l.map((x) => <th key={x.w}>{tr(x.w)}</th>)}</tr></thead><tbody>{rows.map(([t, d, f]) => <tr key={t}><th scope="row">{tr(t)}<small>{tr(d)}</small></th>{l.map((x) => { const [a, b] = f(x); return <td key={x.w} className={b && a < b ? 'gap' : ''}><small className="onlysmall">{tr(x.w)}</small>{b ? <><b>{tr('{0} of {1}', a, b)}</b><i className="mini" aria-hidden="true"><u style={{ width: `${(a / b) * 100}%` }} /></i></> : tr('No paper checked yet')}</td> })}</tr>)}</tbody></table></div>
    <h2 className="sub">{tr('Sessions that needed a question')}</h2><div className="panel">{S.db.sessions.filter((s) => s.story.some((x) => x.kind === 'question')).map((s) => <a key={s.id} className="srow" href={url('review', s.id)}><Num s={s} /><span className="who"><b>{tr(S.titleOf(s))}</b><span>{tr('{0}, site {1}', s.woreda, s.site)}, {S.personName(s.officer)}</span></span><span className="fact wide1">{s.story.filter((x) => x.kind === 'question').at(-1)!.text}</span><Icon n="next" /></a>)}</div></>
}

// ---- finance officer: what a session and a person cost
export function CostPage() {
  const l = T.costBy(), top = Math.max(1, ...l.map((x) => x.each)), sum = l.reduce((n, x) => n + x.sum, 0), people = l.reduce((n, x) => n + x.people, 0)
  return <><Top t={tr('What it costs')} lede={people ? tr('About {0} birr for each person reached, in approved sessions only.', T.birr(sum / people)) : tr('No approved session has a cost yet.')} how={['Only approved sessions count here, so the people are checked.', 'Compare kinds of session, not persons. A small meeting costs more for each person.', 'Use this when the partner asks why a line is high.']} />
    <div className="panel lines goals">{l.map((x) => <article key={x.id}><div><h2>{tr(S.INDICATORS.find((i) => i.id === x.id)!.session)}</h2><div className="goal" aria-hidden="true"><i style={{ width: `${(x.each / top) * 100}%` }} /></div><p>{tr('{0} sessions, {1} people, {2} birr. One session costs about {3} birr.', x.n, x.people, T.birr(x.sum), T.birr(x.session))}</p></div><strong>{T.birr(x.each)}<small>{tr('birr for each person')}</small></strong></article>)}</div><p className="fine">{tr('All amounts are samples.')}</p></>
}

// ---- reporting lead: what is missing, who has it, and one button to ask
export function Missing({ me }: { me: S.Person }) {
  const l = T.beforeSending(), open = l.filter((x) => !x.ok), role = (n: string) => (Object.keys(S.ROLE) as S.Role[]).find((r) => S.ROLE[r] === n)!, [asked, set] = useState<string[]>([]), wait = S.db.sessions.filter((s) => !s.approvedAt)
  return <><Top t={tr(open.length ? 'What is missing for the report' : 'Nothing is missing')} lede={tr('The report can go out with gaps, but it must say so. Here is who can close them.')} how={['Every line is one thing the partner may ask about.', 'Touch Ask to send an alert to the person who has it.', 'You can still send the report. Open sessions are named in it.']} />
    <div className="panel lines">{l.map((x) => { const p = S.everyone().filter((y) => y.role === role(x.who)); return <article key={x.text}><Icon n={x.ok ? 'check' : 'flag'} /><div><h2>{tr(x.text)}</h2><p>{p.map((y) => y.name).join(', ')}, {tr(x.who)}</p></div>{x.ok ? <span className="state st-approved">{tr('Ready')}</span> : asked.includes(x.text) ? <span className="state st-review">{tr('Asked')}</span> : <button className="btn soft" onClick={() => { if (run(T.nudge(me, role(x.who), x.text), tr('{0} has an alert.', p[0]?.name ?? ''))) set([...asked, x.text]) }}>{tr('Ask {0}', p[0]?.name ?? '')}</button>}</article> })}</div>
    {wait.length > 0 && <><h2 className="sub">{tr('Sessions that are not counted yet')}</h2><div className="panel">{wait.map((s) => <a key={s.id} className="srow" href={url('sessions', s.id)}><Num s={s} /><span className="who"><b>{tr(S.titleOf(s))}</b><span>{tr('{0}, site {1}', s.woreda, s.site)}</span></span><span className={'state st-' + S.statusOf(s)}>{tr(WORD[S.statusOf(s)])}</span><span className="fact">{tr('With {0}', S.statusOf(s) === 'review' ? S.db.people.find((p) => p.role === 'reviewer')!.name : S.personName(s.officer))}</span><Icon n="next" /></a>)}</div></>}</>
}

// ---- administrator: languages, and a copy of the data
export function Words({ me }: { me: S.Person }) {
  const am: Record<string, string> = { ...amharic, ...amharicDesk, ...amharicPanels }, n = FIRST_WORDS.filter((w) => S.desk.words[w]).length
  return <><Top t={tr('Languages')} lede={tr('English is ready. Amharic and Afar are drafts. A native speaker has corrected {0} of {1} first words in Afar.', n, FIRST_WORDS.length)} how={['Sit with a person who speaks Afar as a first language.', 'Correct each word the way they say it. It is saved when you leave the field.', 'Choose Qafar af at the side. Words that are missing stay in English.']} />
    <p className="hint"><Icon n="words" /><span>{tr('The Afar text is a machine draft. A wrong word about these subjects can hurt, so a native speaker must read it before real use.')}</span></p>
    <div className="panel scroll wordlist"><table><thead><tr><th>English</th><th>አማርኛ</th><th>Qafar af</th></tr></thead><tbody>{FIRST_WORDS.map((w) => <tr key={w}><th scope="row">{w}</th><td lang="am">{am[w] ?? ''}</td><td><input defaultValue={S.desk.words[w] ?? AFAR[w] ?? ''} maxLength={120} aria-label={tr('{0} in Afar', w)} placeholder={tr('Not written yet')} onBlur={(e) => { if (e.target.value.trim() !== (S.desk.words[w] ?? AFAR[w] ?? '')) run(T.setWord(me, w, e.target.value), 'Saved') }} /></td></tr>)}</tbody></table></div></>
}
export function Copy({ me }: { me: S.Person }) {
  const [sure, ask] = useState(false), n: [string, number][] = [['Sessions', S.db.sessions.length], ['Questions', S.desk.voices.length], ['Agreed actions', S.desk.actions.length], ['People with access', S.everyone().filter((p) => p.active).length], ['Lines in the activity list', S.allLog().length]]
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ madeAt: S.iso(S.now()), record: S.db, desks: S.desk, talk: S.talk }, null, 1)], { type: 'application/json' })); a.download = `alignafrica-copy-${S.dayValue(S.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); S.logExport(me, 'a copy of all data'); toast('The copy is in your downloads. Keep it in a safe place.') }
  return <><Top t={tr('Copy of the data')} lede={tr('Everything in this demo lives in this browser. A copy keeps it if the browser is cleared.')} how={['Save a copy once a week.', 'Keep it where only you and the director can open it.', 'In real use the server makes this copy every night. That part is not built yet.']}><button className="btn" onClick={save}><Icon n="copy" />{tr('Save a copy')}</button></Top>
    <dl className="panel gloss nums">{n.map(([a, b]) => <div key={a}><dt>{tr(a)}</dt><dd>{b}</dd></div>)}</dl>
    <LockedCopy me={me} />
    <h2 className="sub">{tr('Start the demo again')}</h2><div className="panel pad"><p>{tr('This removes everything entered in this browser and brings the sample data back.')}</p><button className="btn soft" onClick={() => ask(true)}>{tr('Bring the sample data back')}</button></div>
    {sure && <Dialog title={tr('Remove everything entered here?')} close={() => ask(false)}><p>{tr('Save a copy first if you still need it.')}</p><div className="row"><button className="btn red" onClick={() => { S.reset(); ask(false); toast('The sample data is back.') }}>{tr('Yes, start again')}</button><button className="btn soft" onClick={() => ask(false)}>{tr('Not now')}</button></div></Dialog>}</>
}
