import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as S from './store'
import { Landing, Enter, homeOf } from './landing'
import { Overview, Sessions, Mine, Plan } from './field'
import { Groups, Month, Targets, Recounts, Money, Costs } from './roles'
import { Voices, Answers, Actions, Places, Team } from './community'
import { Home, Help, Find, Count, Quality, CostPage, Missing, Words, Copy, type Tool } from './desks'
import * as T from './tools'
import { Review, ReportPage, Partners, Pilot, Safeguarding, Log, TalkPage } from './office'
import { Accounts, Asks, Connect, Overview2, Security, Size, useIdle } from './bigger'
import { openAsks } from './org'
import * as W from './work'
import { addable } from './adding'
import { Command, RegionPage, Signal, StaffPage, StandIn, Tasks } from './workpages'
import { useStore, useHash, parts, url, go, ThemeButton, Icon, Toast, Wait, Dialog, toast, tr, time, lang, setLang, chosen, LANGS, Rest } from './ui'
import './index.css'

// Every page: its name, what it is for in one line, who has it. `less` pages stand lower in the list, they are not for every day.
type Page = Tool & { who: S.Role[]; less?: boolean; show: (p: { me: S.Person; id: string }) => React.ReactNode }
const ALL = Object.keys(S.ROLE) as S.Role[], CREW = ALL.filter((r) => r !== 'board')
/** Pages that only make sense for the person who meets the community. Everything else opens for the executive director. */
const OWN = ['my', 'count', 'groups', 'month']
const PAGES: Page[] = [
  { id: 'my', name: 'My sessions', about: 'Write how many people came', who: ['officer'], n: (p) => S.db.sessions.filter((s) => s.officer === p.id && ['missing', 'returned'].includes(S.statusOf(s))).length, show: Mine },
  { id: 'count', name: 'Count people', about: 'Touch once for each person', who: ['officer'], show: Count },
  { id: 'review', name: 'Check numbers', about: 'Approve a number or ask about it', who: ['reviewer'], n: () => S.countOf('review'), show: Review },
  { id: 'money', name: 'Budget', about: 'What is spent, what is left', who: ['finance', 'finlead'], n: () => T.budget().filter((b) => b.off && !b.why).length, show: Money },
  { id: 'costs', name: 'Payments', about: 'Collect receipts and close payments', who: ['finance', 'finlead'], n: () => S.desk.costs.filter((c) => !c.paper).length, show: Costs },
  { id: 'cost', name: 'What it costs', about: 'Cost of one session and one person', who: ['finance', 'finlead'], show: CostPage },
  { id: 'overview', name: 'Overview', about: 'All programmes and regions in one view', who: ['director', 'reporting', 'board', 'manager', 'merl', 'gesi', 'comms', 'finlead'], show: Overview2 },
  { id: 'tasks', name: 'Tasks', about: 'Give work, do it, and see what is late', who: CREW, n: (p) => W.tasksFor(p).filter((x) => (x.who === p.id && W.isLate(x)) || (x.by === p.id && x.who !== p.id && ['stuck', 'done'].includes(x.state))).length, show: Tasks },
  { id: 'region', name: 'My region', about: 'The work, the people and the numbers of one place', who: CREW, show: RegionPage },
  { id: 'staff', name: 'Who works where', about: 'Every office, every job, and who leads whom', who: CREW, show: StaffPage },
  { id: 'report', name: 'Partner report', about: 'Write, check, sign and share it', who: ['reporting', 'director'], n: (p) => Number(p.role === 'director' && S.report()?.status === 'sent') + Number(p.role === 'reporting' && ['returned', 'approved'].includes(S.report()?.status ?? '')), show: ReportPage },
  { id: 'missing', name: 'What is missing', about: 'See who holds something, and ask', who: ['reporting'], n: () => T.beforeSending().filter((x) => !x.ok).length, show: Missing },
  { id: 'field', name: 'Sessions', about: 'See where each session stands', who: ['coordinator'], n: () => S.countOf('missing') + S.countOf('returned'), show: Overview },
  { id: 'voices', name: 'Questions', about: 'What people ask, and the answers', who: ['officer', 'coordinator', 'director', 'manager', 'gesi'], n: (p) => S.desk.voices.filter((v) => (p.role === 'officer' ? v.by === p.id && T.voiceState(v) === 'tell' : S.may(p, 'answer') && !v.answeredAt)).length, show: Voices },
  { id: 'recount', name: 'Paper check', about: 'Compare a number with the paper sheet', who: ['reviewer', 'merl'], show: Recounts },
  { id: 'team', name: 'Your team', about: 'What each mobilizer still has to do', who: ['coordinator'], show: Team },
  { id: 'plan', name: 'Work plan', about: 'Plan sessions and see the visits', who: ['coordinator'], show: Plan },
  { id: 'groups', name: 'Groups', about: 'Get ready for a visit, agree the next one', who: ['officer'], show: Groups },
  { id: 'targets', name: 'Targets', about: 'How many people we hoped to reach', who: ['reviewer', 'reporting', 'director', 'merl', 'manager'], show: Targets },
  { id: 'money', name: 'Budget', about: 'What is spent, what is left', who: ['director'], show: Money },
  { id: 'quality', name: 'Quality', about: 'Where the numbers are weak, and why', who: ['reviewer', 'merl'], show: Quality },
  { id: 'people', name: 'People', about: 'Who may come in, and who may not', who: ['admin'], show: Accounts },
  { id: 'security', name: 'Security', about: 'What protects the data, and what to do when something goes wrong', who: ['admin'], show: Security },
  { id: 'asks', name: 'Access to decide', about: 'Agree or refuse access that IT asks for', who: ['director'], n: () => openAsks().length, show: Asks },
  { id: 'safe', name: 'Before real use', about: 'Rules that must be agreed first', who: ['admin'], show: Safeguarding },
  { id: 'words', name: 'Languages', about: 'Correct the Afar words with a native speaker', who: ['admin'], show: Words },
  { id: 'talk', name: 'Messages', about: 'Write to your team', who: CREW, n: S.unreadTalk, show: TalkPage },
  { id: 'answers', name: 'Answers', about: 'Short answers people often need', who: ['officer', 'coordinator', 'gesi'], less: true, show: Answers },
  { id: 'month', name: 'My report', about: 'Two sentences for the coordinator', who: ['officer'], less: true, n: (p) => Number(!S.desk.months[p.id]), show: Month },
  { id: 'places', name: 'Places', about: 'Is the road open? Look before you travel', who: ['officer', 'coordinator', 'logistics'], less: true, show: Places },
  { id: 'actions', name: 'Agreed actions', about: 'Who promised what, until when', who: ['officer', 'coordinator', 'reviewer', 'finance', 'reporting', 'director', 'admin'], less: true, n: (p) => S.desk.actions.filter((a) => a.owner === p.id && !a.doneAt).length, show: Actions },
  { id: 'report', name: 'Partner report', about: 'Read it before it goes out', who: ['reviewer', 'board', 'manager', 'comms', 'merl', 'finlead'], less: true, show: ReportPage },
  { id: 'sessions', name: 'All sessions', about: 'Find any session', who: ['reviewer', 'reporting', 'director', 'manager', 'merl'], less: true, show: Sessions },
  { id: 'partners', name: 'Partners', about: 'Who we report to, and when', who: ['coordinator', 'reporting', 'comms'], less: true, show: Partners },
  { id: 'pilot', name: 'Pilot', about: 'Did it work? Continue, change or stop', who: ['director', 'board'], less: true, show: Pilot },
  { id: 'connect', name: 'Connections', about: 'Files for DHIS2, IATI, Excel and Kobo', who: ['admin', 'reporting', 'merl'], less: true, show: Connect },
  { id: 'overview', name: 'Overview', about: 'All programmes and regions in one view', who: ['reviewer', 'coordinator', 'admin'], less: true, show: Overview2 },
  { id: 'security', name: 'Security', about: 'What protects the data, and what to do when something goes wrong', who: ['director'], less: true, show: Security },
  { id: 'size', name: 'Size and speed', about: 'Try it with a hundred thousand sessions', who: ['admin'], less: true, show: Size },
  { id: 'copy', name: 'Copy of the data', about: 'Save a copy, or start the demo again', who: ['admin'], less: true, show: Copy },
  { id: 'log', name: 'Activity', about: 'Who did what, and when', who: ['admin', 'director'], less: true, show: Log },
  { id: 'help', name: 'Help', about: 'Who does what, and what the words mean', who: ALL, less: true, show: Help },
]
function Languages() { return <div className="langs" role="group" aria-label={tr('Language')}>{LANGS.map((l) => <button key={l.id} lang={l.id} aria-pressed={chosen() === l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div> }
const FIRST = ['tasks', 'region', 'staff', 'overview', 'report', 'asks', 'voices', 'talk']
function pagesOf(me: S.Person): Page[] {
  const wide = !W.scopeOf(me).region, name = (p: Page) => (p.id === 'region' ? { ...p, name: wide ? 'Regions' : 'My region' } : p)
  if (me.role !== 'exec') return PAGES.filter((p) => p.who.includes(me.role)).map(name)
  const seen = new Set<string>(), all = PAGES.filter((p) => !OWN.includes(p.id) && !seen.has(p.id) && seen.add(p.id)).map(name), top = FIRST.map((f) => all.find((p) => p.id === f)!)
  return [...top.map((p) => ({ ...p, less: false })), ...all.filter((p) => !FIRST.includes(p.id)).map((p) => ({ ...p, less: true, n: undefined }))]
}
function Work() {
  const me = S.user()!, { page, id, live } = parts(), mine = pagesOf(me), at = mine.find((p) => p.id === page), [menu, set] = useState(''), main = useRef<HTMLElement>(null), list = useRef<HTMLElement>(null), seen = S.noticesOf(me), new1 = seen.filter((n) => !n.seen).length, key = at?.id ?? (me.role === 'exec' ? 'office' : 'home')
  useEffect(() => { document.title = `${tr(at?.name ?? (me.role === 'exec' ? 'Executive office' : 'My day'))}, alignAfrica`; if (!live) scrollTo(0, 0); else main.current?.closest('.office')?.scrollTo(0, 0); list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }) }, [key, me.id, lang()])
  useEffect(() => { const f = () => set('add'); addEventListener('addnew', f); return () => removeEventListener('addnew', f) }, [])
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); set('find') } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  useIdle(!live, () => { S.leave(); location.hash = '#/enter'; toast(tr('Nobody touched the screen for {0} minutes, so we signed you out.', S.desk.org.idle)) })
  const [more, unfold] = useState<boolean | null>(null), wide = more ?? !!at?.less; useEffect(() => { if (at?.less) unfold(null) }, [key])
  const has = (p: string) => mine.some((x) => x.id === p), to = (n: S.Notice) => {
    set(''); const t = n.title.toLowerCase(), ses = ['my', 'review', 'field', 'sessions'].find(has) ?? ''
    if (n.ref === 'report') return go(has('report') ? 'report' : 'home'); if (/receipts/.test(t) && n.ref) return go(has('costs') ? 'costs' : 'talk', n.ref); if (n.ref && ses) return go(ses, n.ref)
    if (/task|could not be sent/.test(t)) return go('tasks'); if (/access/.test(t)) return go(has('asks') ? 'asks' : 'people'); if (/incident/.test(t)) return go('security')
    if (/activity report/.test(t)) return go(has('month') ? 'month' : has('team') ? 'team' : 'home'); if (/community|answer/.test(t)) return go(has('voices') ? 'voices' : 'home'); if (/agreed|action/.test(t)) return go('actions'); if (/travel|place/.test(t)) return go(has('places') ? 'places' : 'home'); go('home')
  }
  const Item = ({ p }: { p: Tool }) => { const n = p.n?.(me) ?? 0; return <a href={url(p.id)} aria-current={p.id === key ? 'page' : undefined} onClick={() => set('')}><Icon n={p.id} /><span>{tr(p.name)}</span>{n > 0 && <i>{n}</i>}</a> }
  const boss = me.role === 'exec', home: Tool = { id: boss ? 'office' : 'home', name: boss ? 'Executive office' : 'My day', about: '' }, often = mine.filter((p) => !p.less), less = mine.filter((p) => p.less), quick = [home, ...often.slice(0, 3)], adds = addable(me, has), Show = at?.show
  return <div className={'work' + (boss ? ' chief' : '')} lang={lang()}>
    <nav className="sidelist" ref={list} aria-label={tr('Pages')}><a className="mark" href="#/" aria-label={tr('alignAfrica, front page')}><img src="./brand/logo-160.webp" width="46" height="46" alt="" /><span>alignAfrica</span></a>
      <button className="findbtn" onClick={() => set('find')}><Icon n="search" /><span>{tr('Find')}</span></button>
      {adds.length > 0 && <button className="findbtn addbtn" onClick={() => set('add')}><Icon n="plus" /><span>{tr('Add')}</span></button>}
      <div className="items"><Item p={home} />{often.map((p) => <Item key={p.id} p={p} />)}{less.length > 3 ? <button className={'group' + (wide ? ' up' : '')} aria-expanded={wide} onClick={() => unfold(!wide)}><span>{tr(boss ? 'The other desks' : 'Sometimes')}</span>{!wide && less.some((p) => p.n?.(me)) ? <i>{less.reduce((n, p) => n + (p.n?.(me) ?? 0), 0)}</i> : <b>{less.length}</b>}<Icon n="down" /></button> : <h2>{tr('Sometimes')}</h2>}{(less.length <= 3 || wide) && less.map((p) => <Item key={p.id} p={p} />)}</div>
      <div className="mefoot"><Languages /><div><button className="person" onClick={() => set('me')} aria-label={tr('{0}, your account', me.name)}><b className="face" aria-hidden="true">{me.name[0]}</b><span><b>{me.name}</b>{tr(S.ROLE[me.role])}</span></button><button className={'icon bell' + (new1 ? ' new' : '')} aria-label={new1 ? tr('Alerts, {0} new', new1) : tr('Alerts')} onClick={() => set('alerts')}><Icon n="bell" /></button>{!live && <ThemeButton />}</div></div></nav>
    <main ref={main} key={key + me.id}><Signal me={me} />{at && <StandIn me={me} page={at.id} />}{Show ? <Show me={me} id={id} /> : boss ? <Command me={me} /> : <Home me={me} tools={mine} />}</main>
    <nav className="bottombar" aria-label={tr('Pages')}>{quick.map((p) => <Item key={p.id} p={p} />)}<button onClick={() => set('more')} aria-current={quick.some((p) => p.id === key) ? undefined : 'page'}><Icon n="more" /><span>{tr('More')}</span>{new1 > 0 && <i>{new1}</i>}</button></nav>
    {menu === 'find' && <Find me={me} tools={mine} close={() => set('')} />}
    {menu === 'add' && <Dialog title={tr('What do you want to add?')} close={() => set('')}><div className="hits">{adds.map((x) => <a key={x.t} href={url(x.page, x.id)} onClick={() => set('')}><Icon n={x.page} /><span><b>{tr(x.t)}</b><span>{tr(x.about)}</span></span></a>)}</div></Dialog>}
    {menu === 'more' && <Dialog title={tr('Everything you can do')} close={() => set('')}><div className="hits">{adds.length > 0 && <button onClick={() => set('add')}><Icon n="plus" /><span><b>{tr('Add')}</b><span>{tr('Everything you can write down')}</span></span></button>}<button onClick={() => set('alerts')}><Icon n="bell" /><span><b>{tr('Alerts')}</b><span>{new1 ? tr('{0} new', new1) : tr('Nothing new')}</span></span></button><button onClick={() => set('find')}><Icon n="search" /><span><b>{tr('Find')}</b><span>{tr('Write a place, a name or a word')}</span></span></button>{mine.filter((p) => !quick.includes(p)).map((p) => <a key={p.id} href={url(p.id)} onClick={() => set('')}><Icon n={p.id} /><span><b>{tr(p.name)}</b><span>{tr(p.about)}</span></span></a>)}</div><Languages /><div className="row"><button className="btn soft" onClick={() => set('me')}>{me.name}</button>{!live && <ThemeButton />}</div></Dialog>}
    {menu === 'alerts' && <Dialog title={tr('Alerts')} close={() => { S.seeNotices(me); set('') }}>{seen.length ? <ul className="alerts"><Rest n={6} li>{seen.slice(0, 40).map((n, i) => <li key={i} className={n.seen ? '' : 'new'}><button onClick={() => { S.seeNotices(me); to(n) }}><b>{tr(n.title)}</b><p>{tr(n.text)}</p><time>{time(n.at)}</time></button></li>)}</Rest></ul> : <p>{tr('No alerts yet')}</p>}</Dialog>}
    {menu === 'me' && <Dialog title={me.name} close={() => set('')}><p>{tr(S.ROLE[me.role])}. {tr('Sample name.')}</p><h3>{tr('Language')}</h3><Languages />{chosen() === 'am' && <p className="fine">{tr('Amharic text is a draft and needs a native review.')}</p>}{chosen() === 'aa' && <p className="fine">{tr('Afar text is a draft and needs a native review. What we could not check stays in English.')}</p>}{me.role === 'officer' && <><h3>{tr('What this phone never collects')}</h3><ul className="never">{['Names of participants', 'Case details of children or survivors', 'Photos and exact location'].map((x) => <li key={x}>{tr(x)}</li>)}</ul></>}<button className="btn" onClick={() => { S.leave(); location.hash = '#/enter' }}><Icon n="exit" />{tr('Sign out')}</button></Dialog>}</div>
}

// ---- phone and office together, for a meeting
const had = (k: string) => !!S.find('S-12')?.story.some((l) => l.kind === k), ok12 = () => !!S.find('S-12')?.approvedAt
const STEPS: [string, string, string, string, () => boolean][] = [
  ['See the gap', 'Open session 12, the one without an update, and remind Hawa.', 'mahlet', 'field/S-12', () => had('reminder') || had('sent')],
  ['Record without signal', 'On the phone, turn the signal off. Record session 12 with 330 people, 20 of them women and girls.', '', 'field', () => !!S.db.phone['S-12'] || had('sent')],
  ['The signal returns', 'Turn the signal on. Session 12 moves to Being checked by itself.', '', 'field', () => had('sent')],
  ['Ask', '330 is far outside the usual size. Send Hawa a question.', 'dawit', 'review/S-12', () => had('question') || ok12()],
  ['Answer from the field', 'On the phone, correct 330 to 33, write an answer and send again.', '', 'review/S-12', () => had('answer') || ok12()],
  ['Approve', 'The number is back in the usual size. Approve it.', 'dawit', 'review/S-12', ok12],
  ['Make the report', 'Make a draft, start the summary from the figures and send it.', 'sara', 'report', () => !!S.report() && S.report()!.status !== 'draft' && !S.stale()],
  ['Sign', 'Read the report and approve it.', 'tesfaye', 'report', () => ['approved', 'shared'].includes(S.report()?.status ?? '')],
]
function Live() {
  const [up, set] = useState(false), n = STEPS.findIndex((s) => !s[4]()), st = STEPS[n], me = S.user(), ready = st && (!st[2] || st[2] === me?.id), [sure, ask] = useState(false), [k, reload] = useState(0)
  useEffect(() => { S.preparePhone(); if (!S.user() || S.user()!.role === 'officer') S.seat('mahlet') }, [])
  return <div className="live2"><div className="guide"><a className="backlink" href="#/enter"><Icon n="back" />Leave</a><div className="pips" role="img" aria-label={n < 0 ? 'All steps done' : `Step ${n + 1} of ${STEPS.length}`}>{STEPS.map((s, i) => <i key={i} className={i === n ? 'now' : s[4]() ? 'done' : ''} />)}</div><p aria-live="polite"><b>{st ? st[0] : 'The story is complete'}.</b> {st ? st[1] : 'One field update became a partner report.'}</p>{st && !ready && <button className="btn" onClick={() => { S.seat(st[2]); location.hash = '#/live/' + st[3] }}>Continue as {S.personName(st[2])}</button>}<button className="link" onClick={() => ask(true)}>Start again</button><ThemeButton /></div>
    <div className="phone"><div>{!up && <Wait text="The phone is starting" />}<iframe key={k} title="The community mobilizer's phone" src="./phone/index.html" onLoad={(e) => { const d = e.currentTarget.contentDocument; let i = 0; const look = () => { if (d?.querySelector('flt-glass-pane, flutter-view') || i++ > 80) setTimeout(() => set(true), 500); else setTimeout(look, 250) }; look() }} /></div></div>
    <div className="office">{me ? <Work /> : <Enter />}</div>
    {sure && <Dialog title="Start the demo again?" close={() => ask(false)}><p>Everything entered in this browser is removed and the sample data returns.</p><div className="row"><button className="btn" onClick={() => { S.reset(); try { sessionStorage.removeItem('align_offline') } catch { /* nothing kept */ } S.seat('mahlet'); location.hash = '#/live/field'; ask(false); set(false); reload((x) => x + 1) }}>Start again</button><button className="btn soft" onClick={() => ask(false)}>Not now</button></div></Dialog>}
    <p className="toosmall">Two screens need more room. Open this page on a laptop, or <a href="#/enter">go in as one person</a>.</p></div>
}
function App() {
  useStore(); useHash(); const [, again] = useState(0); useEffect(() => { const f = () => again((n) => n + 1); addEventListener('spoken', f); return () => removeEventListener('spoken', f) }, []); const { live, page } = parts(), me = S.user()
  const view = live ? <Live /> : !page || !/^[a-z]+$/.test(page) ? <Landing /> : page === 'enter' || !me ? <Enter /> : <Work />
  useEffect(() => { if (!page || page === 'enter') { document.title = page ? tr('Sign in') + ', alignAfrica' : 'alignAfrica, from Afambo to Addis Ababa'; scrollTo(0, 0) } }, [page])
  useEffect(() => { document.documentElement.lang = lang() })
  return <>{view}<Toast /></>
}
S.start()
// The site opens without a signal after the first visit. Not while developing, where the files change all the time.
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* the site still works with a signal */ }) })
createRoot(document.getElementById('root')!).render(<App />)
