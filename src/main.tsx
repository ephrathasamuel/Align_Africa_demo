import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as S from './store'
import { Landing, Enter, Mark, homeOf } from './landing'
import { Overview, Sessions, Mine, Plan } from './field'
import { Groups, Voices, Month, Targets, Recounts, Money, Costs, Today } from './roles'
import { standAt, standsIn } from './ground'
import * as T from './tools'
import { Review, ReportPage, Partners, Pilot, Access, Safeguarding, Log, TalkPage } from './office'
import { useStore, useHash, parts, url, go, ThemeButton, Icon, Toast, Wait, Dialog, amharicOn, tr, toast } from './ui'
import './index.css'

type Page = { id: string; name: string; who: S.Role[]; n?: (p: S.Person) => number; show: (p: { me: S.Person; id: string }) => React.ReactNode }
const PAGES: Page[] = [
  { id: 'my', name: 'Sessions', who: ['officer'], n: (p) => S.db.sessions.filter((s) => s.officer === p.id && ['missing', 'returned'].includes(S.statusOf(s))).length, show: Mine },
  { id: 'groups', name: 'Groups', who: ['officer'], show: Groups },
  { id: 'today', name: 'Today', who: ['director'], show: Today },
  { id: 'review', name: 'Review', who: ['reviewer'], n: () => S.countOf('review'), show: Review },
  { id: 'recount', name: 'Paper check', who: ['reviewer'], show: Recounts },
  { id: 'field', name: 'Overview', who: ['coordinator'], show: Overview },
  { id: 'plan', name: 'Work plan', who: ['coordinator'], show: Plan },
  { id: 'money', name: 'Budget', who: ['finance'], show: Money },
  { id: 'costs', name: 'Payments', who: ['finance'], n: () => S.desk.costs.filter((c) => !c.paper).length, show: Costs },
  { id: 'report', name: 'Report', who: ['reporting', 'director', 'reviewer'], n: (p) => Number(p.role === 'director' && S.report()?.status === 'sent') + Number(p.role === 'reporting' && ['returned', 'approved'].includes(S.report()?.status ?? '')), show: ReportPage },
  { id: 'targets', name: 'Targets', who: ['reviewer', 'reporting', 'director'], show: Targets },
  { id: 'money', name: 'Budget', who: ['director'], show: Money },
  { id: 'voices', name: 'Community', who: ['officer', 'coordinator', 'director'], n: (p) => S.desk.voices.filter((v) => (p.role === 'officer' ? v.by === p.id && T.voiceState(v) === 'tell' : p.role === 'coordinator' && !v.answeredAt)).length, show: Voices },
  { id: 'month', name: 'My report', who: ['officer'], n: (p) => Number(!S.desk.months[p.id]), show: Month },
  { id: 'sessions', name: 'Sessions', who: ['coordinator', 'reviewer', 'reporting'], show: Sessions },
  { id: 'partners', name: 'Partners', who: ['coordinator', 'reporting'], show: Partners },
  { id: 'pilot', name: 'Pilot', who: ['director'], show: Pilot },
  { id: 'people', name: 'People', who: ['admin'], show: Access },
  { id: 'safe', name: 'Safeguarding', who: ['admin'], show: Safeguarding },
  { id: 'log', name: 'Activity', who: ['admin', 'director'], show: Log },
  { id: 'talk', name: 'Talk', who: ['officer', 'coordinator', 'reviewer', 'finance', 'reporting', 'director', 'admin'], n: S.unreadTalk, show: TalkPage },
]
function Work() {
  const me = S.user()!, { page, id, live } = parts(), mine = PAGES.filter((p) => p.who.includes(me.role)), at = mine.find((p) => p.id === page) ?? mine.find((p) => p.id === homeOf(me.role))!, [menu, set] = useState(''), box = useRef<HTMLDivElement>(null), main = useRef<HTMLElement>(null), new1 = S.noticesOf(me).filter((n) => !n.seen).length, [, again] = useState(0)
  useEffect(() => { document.title = `${at.name}, alignAfrica`; if (!live) scrollTo(0, 0); else main.current?.closest('.office')?.scrollTo(0, 0); box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [at.id, me.id])
  const lang = () => { try { localStorage.setItem('flutter.align_lang', JSON.stringify(amharicOn() ? 'en' : 'am')) } catch { toast('This browser does not keep the language.') } again((n) => n + 1) }
  standAt(standsIn(me)); const Show = at.show, seen = S.noticesOf(me), to = (n: S.Notice) => { set(''); if (!n.ref) return /community/i.test(n.title) || /report/i.test(n.title) ? go(me.role === 'officer' && /needed/.test(n.title) ? 'month' : me.role === 'officer' || me.role === 'coordinator' ? 'voices' : homeOf(me.role)) : undefined; if (n.ref === 'report') return go('report'); go(me.role === 'officer' ? 'my' : me.role === 'reviewer' ? 'review' : me.role === 'coordinator' ? 'field' : me.role === 'reporting' ? 'sessions' : 'talk', n.ref) }
  return <div className="work" lang={me.role === 'officer' && amharicOn() ? 'am' : 'en'}><div className="shell"><header className="menu"><Mark /><nav ref={box} aria-label="Pages">{mine.map((p) => { const n = p.n?.(me) ?? 0; return <a key={p.id} href={url(p.id)} aria-current={p === at ? 'page' : undefined}><span>{tr(p.name)}</span>{n > 0 && <i>{n}</i>}</a> })}</nav>
    <div className="foot"><button className="person" onClick={() => set('me')} aria-label={`${me.name}, ${S.ROLE[me.role]}, your account`}><b>{me.name}</b><span>{S.ROLE[me.role]}</span></button>{me.role === 'officer' && <button className="icon lang" onClick={lang} aria-label={amharicOn() ? 'Switch to English' : 'Switch to Amharic'}>{amharicOn() ? 'EN' : 'አማ'}</button>}<button className={'icon bell' + (new1 ? ' new' : '')} aria-label={new1 ? `Alerts, ${new1} new` : 'Alerts'} onClick={() => set('alerts')}><Icon n="bell" /></button>{!live && <ThemeButton />}</div></header>
    <main ref={main} key={at.id}><Show key={at.id + me.id} me={me} id={id} /></main></div>
    {menu === 'alerts' && <Dialog title={tr('Alerts')} close={() => { S.seeNotices(me); set('') }}>{seen.length ? <ul className="alerts">{seen.slice(0, 40).map((n, i) => <li key={i} className={n.seen ? '' : 'new'}><button onClick={() => { S.seeNotices(me); to(n) }}><b>{tr(n.title)}</b><p>{n.text}</p><time>{S.stamp(n.at)}</time></button></li>)}</ul> : <p>{tr('No alerts yet')}</p>}</Dialog>}
    {menu === 'me' && <Dialog title={me.name} close={() => set('')}><p>{S.ROLE[me.role]}. Sample name.</p>{me.role === 'officer' && <><h3>{tr('What this phone never collects')}</h3><ul className="never">{['Names of participants', 'Case details of children or survivors', 'Photos and exact location'].map((x) => <li key={x}>{tr(x)}</li>)}</ul>{amharicOn() && <p className="fine">{tr('Amharic text is a draft and needs a native review.')}</p>}</>}<button className="btn" onClick={() => { S.leave(); location.hash = '#/enter' }}><Icon n="exit" />{tr('Sign out')}</button></Dialog>}</div>
}

// ---- phone and office together, for a meeting
const had = (k: string) => !!S.find('S-12')?.story.some((l) => l.kind === k), ok12 = () => !!S.find('S-12')?.approvedAt
const STEPS: [string, string, string, string, () => boolean][] = [
  ['See the gap', 'Open session 12, the one without an update, and remind Hawa.', 'mahlet', 'field/S-12', () => had('reminder') || had('sent')],
  ['Record without signal', 'On the phone, turn the signal off. Record session 12 with 330 people, 20 of them women and girls.', '', 'field', () => !!S.db.phone['S-12'] || had('sent')],
  ['The signal returns', 'Turn the signal on. Session 12 moves to In review by itself.', '', 'field', () => had('sent')],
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
  useStore(); useHash(); const { live, page } = parts(), me = S.user()
  const view = live ? <Live /> : !page || !/^[a-z]+$/.test(page) ? <Landing /> : page === 'enter' || !me ? <Enter /> : <Work />
  useEffect(() => { if (!page || page === 'enter') { document.title = page ? 'Go in, alignAfrica' : 'alignAfrica, from Afambo to Addis Ababa'; scrollTo(0, 0) } }, [page])
  return <>{view}<Toast /></>
}
S.start()
createRoot(document.getElementById('root')!).render(<App />)
