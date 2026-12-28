import { Children, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import * as S from './store'
import { tr, time } from './lang'

export const useStore = () => useSyncExternalStore(S.listen, S.snapshot)
export const useHash = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, () => location.hash)
export const parts = () => { const a = location.hash.replace(/^#\/?/, '').split('/'), live = a[0] === 'live'; if (live) a.shift(); return { live, page: a[0] ?? '', id: decodeURIComponent(a[1] ?? '') } }
export const url = (page: string, id = '') => `#/${parts().live ? 'live/' : ''}${page}${id ? '/' + encodeURIComponent(id) : ''}`
export const go = (page: string, id = '') => { location.hash = url(page, id) }

// light and dark, the same choice as the phone app
const TK = 'flutter.align_theme'
export const isDark = () => document.documentElement.dataset.theme === 'dark'
export function setDark(on: boolean) {
  const run = () => { document.documentElement.dataset.theme = on ? 'dark' : 'light'; dispatchEvent(new Event('themed')) }
  try { localStorage.setItem(TK, JSON.stringify(on ? 'dark' : 'light')) } catch { /* the choice lasts for this visit */ }
  const d = document as Document & { startViewTransition?: (f: () => void) => void }
  typeof d.startViewTransition === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? d.startViewTransition(run) : run()
}
export function ThemeButton() {
  const [d, set] = useState(isDark); useEffect(() => { const f = () => set(isDark()); addEventListener('themed', f); return () => removeEventListener('themed', f) }, [])
  return <button className="icon" onClick={() => setDark(!d)} aria-label={tr(d ? 'Switch to light mode' : 'Switch to dark mode')}><svg viewBox="0 0 24 24" aria-hidden="true">{d ? <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" /></> : <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" />}</svg></button>
}
const ICON: Record<string, string> = { tasks: 'M5 4h14v16H5zM8.500 9l1.200 1.200L12 8M14 9h2.500M8.500 15l1.200 1.200L12 14M14 15h2.500', region: 'M4 6.500l5-2 6 2 5-2v13l-5 2-6-2-5 2zM9 4.500v13M15 6.500v13', staff: 'M12 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM12 8v4M5 16v-4h14v4M5 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM19 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', office: 'M12 3l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.400 6.800 19.200l1-5.900L3.500 9.200l5.900-.8z', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', overview: 'M4 20V10M9.500 20V5M15 20v-8M20.500 20V8', security: 'M12 3l7 3v5.500c0 4.500-3 7.500-7 9.500-4-2-7-5-7-9.500V6zM9 12l2.200 2.200L15.200 10', asks: 'M8 11a4 4 0 1 1 3.500-2L20 17.500V20h-3v-2h-2v-2h-2l-2.500-3', connect: 'M9 7V3.500M15 7V3.500M7 7h10v4a5 5 0 0 1-10 0zM12 16v4.500', size: 'M4 17a8 8 0 1 1 16 0M12 17l4-5.500M12 17h.1', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', count: 'M8 5v14M12 5v14M16 5v14M4.500 16L19.500 8', groups: 'M12 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM5.500 16a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM18.500 16a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 20h6', voices: 'M4 5h16v11H11l-4 4v-4H4zM10 9a2 2 0 1 1 2.500 2v.8M12.500 13.800v.1', answers: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6', month: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', plan: 'M5 6h14v14H5zM5 10h14M9 3.500V7M15 3.500V7M12 12.500v5M9.500 15h5', team: 'M12 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5 20a7 7 0 0 1 14 0', places: 'M12 21c4-5 6.500-8 6.500-11a6.500 6.500 0 0 0-13 0c0 3 2.500 6 6.500 11zM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600z', actions: 'M4 6.500l1.500 1.500L8 5.500M4 13l1.500 1.500L8 12M4 19.500L5.500 21 8 18.500M11 7h9M11 13.500h9M11 20h9', recount: 'M6 3h12v18H6zM9 8h.1M12 8h3M9 12h.1M12 12h3M9 16h.1M12 16h3', targets: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 12v.1', quality: 'M4 20h16M7 20v-7M12 20V6M17 20v-10', money: 'M3.500 7h17v11h-17zM12 15a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6.500 10v.1M17.500 15v.1', costs: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', cost: 'M12 3v18M16.500 7.500C15.500 6 14 5.500 12 5.500c-2.500 0-4.300 1.100-4.300 3.100 0 4.300 9 2.200 9 6.700 0 2-2 3.200-4.700 3.200-2.200 0-4-.8-4.800-2.500', missing: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500v5.500M12 16.300v.1', words: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3.500 12h17M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18', copy: 'M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14', help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.700 9.500a2.400 2.400 0 1 1 3.300 2.200c-.7.3-1 .8-1 1.500v.3M12 16.500v.1', more: 'M5 12h.1M12 12h.1M19 12h.1', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', minus: 'M6 12h12', plus: 'M12 6v12M6 12h12',  field: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z', sessions: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7M9 15l2 2 4-4', my: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7M9 15l2 2 4-4', review: 'M4 6h9M4 12h6M4 18h6M13 15.5l3 3 5-6', report: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', partners: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.500 11a2.500 2.500 0 1 0 0-5M2.500 19a5.500 5.500 0 0 1 11 0M16 14a5 5 0 0 1 5.500 5', pilot: 'M4 20V4M4 20h16M8 15l4-5 3 3 5-7', people: 'M8 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 10h9M18 10v4M15 10v3', safe: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4', log: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4M12 8v4.500l3 2', talk: 'M4 5h16v11H11l-4 4v-4H4z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', flag: 'M12 7v6.5M12 17v.2', send: 'M5 12h14M13 6l6 6-6 6', exit: 'M14 4h5v16h-5M4 12h10M10 8l4 4-4 4' }
export const Icon = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="ic"><path d={ICON[n]} /></svg>

// ---- a session: its number, in the shape and colour of its state
export function Num({ s, size = 40 }: { s: S.Session; size?: number }) {
  const st = S.statusOf(s)
  return <svg className={`num st-${st}`} width={size} height={size} viewBox="0 0 52 52" aria-hidden="true"><rect className="b" x="2" y="2" width="48" height="48" rx="17" />{st === 'review' && <path className="f" d="M2.6 37h46.8A17 17 0 0 1 33 50H19A17 17 0 0 1 2.6 37z" />}<text x="26" y={st === 'review' ? 29 : 32} textAnchor="middle">{S.num(s)}</text></svg>
}
/** The same five words on every page after sign in. The front page keeps its own. */
export const WORD: Record<S.Status, string> = { planned: 'Planned', missing: 'No numbers yet', returned: 'Question open', review: 'Being checked', approved: 'Approved' }
export const State = ({ st, plain }: { st: S.Status; plain?: boolean }) => <span className={`state st-${st}`}>{plain ? S.STATUS[st] : tr(WORD[st])}</span>
export const Wait = ({ text }: { text: string }) => <div className="wait" role="status"><i /><span>{text}</span></div>

// ---- messages, dialogs, fields
let shout: (t: string) => void = () => {}
export const toast = (t: string) => shout(tr(t))
export const run = (no: string | null, yes: string) => { toast(no ?? yes); return !no }
export function Toast() { const [t, set] = useState({ t: '', k: 0 }); useEffect(() => { shout = (x) => set((o) => ({ t: x.replace(/\.\.$/, '.'), k: o.k + 1 })) }, []); useEffect(() => { if (!t.t) return; const h = setTimeout(() => set((o) => ({ t: '', k: o.k })), 4500); return () => clearTimeout(h) }, [t.k]); return <div className="toasts" role="status" aria-live="polite">{t.t && <div key={t.k}>{t.t}</div>}</div> }
export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.querySelector<HTMLElement>('.find input, textarea')?.focus(); return () => d.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => { if (e.target === ref.current) close() }}><div className="dlg"><div className="dlgtop"><h2>{title}</h2><button className="icon" onClick={close} aria-label={tr('Close')}><Icon n="close" /></button></div>{children}</div></dialog>
}
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
export const Bad = ({ t }: { t: string }) => <p className="bad" role="alert">{t && tr(t)}</p>
export function Pick<T extends string>({ items, value, set, label, text }: { items: readonly T[]; value: T; set: (v: T) => void; label: string; text?: (v: T) => string }) { return <div className="pick" role="group" aria-label={label}>{items.map((x) => <button type="button" key={x} aria-pressed={x === value} onClick={() => set(x)}>{text ? text(x) : x}</button>)}</div> }

/** A link that ends in /new opens the form of that page. The address is cleaned at once, so going back does not open it again. */
export function useNew(id: string, open: () => void, word = 'new') { useEffect(() => { if (id !== word) return; history.replaceState(null, '', url(parts().page)); open(); dispatchEvent(new Event('hashchange')) }, [id]) }

export { tr, many, day, longDay, time, lang, setLang, chosen, LANGS } from './lang'
export const trPlace = (s: S.Session) => tr('{0}, site {1}', s.woreda, s.site)
const KIND: Record<string, string> = { plan: 'Session assigned', sent: 'Update sent', question: 'Question from the reviewer', answer: 'Answer', approved: 'Approved', reopened: 'Approval removed', reminder: 'Reminder' }
export const Story = ({ s }: { s: S.Session }) => <ol className="story">{s.story.map((l, i) => <li key={i} className={'k-' + l.kind}><b>{tr(KIND[l.kind] ?? l.kind)}</b><span>{S.personName(l.by)}, {time(l.at)}</span><p>{['question', 'answer'].includes(l.kind) ? l.text : tr(l.text)}</p></li>)}</ol>
/** Every page starts the same way: what this is, one sentence, the main button, and three steps for somebody who is new. */
export function Top({ t, lede, how, children }: { t: string; lede?: ReactNode; how?: string[]; children?: ReactNode }) {
  const [on, set] = useState(false)
  return <div className="top1"><div className="toprow"><div><h1>{t}</h1>{lede && <p className="lede">{lede}</p>}</div>{(children || how) && <div className="row">{children}{how && <button className="howbtn" aria-expanded={on} onClick={() => set(!on)}><Icon n="help" />{tr('How this page works')}</button>}</div>}</div>{on && how && <ol className="how">{how.map((x) => <li key={x}>{tr(x)}</li>)}</ol>}</div>
}
export const WHEN: Record<string, string> = { late: 'Late', today: 'Today', soon: 'Soon' }
export const Due = ({ w }: { w: string }) => <span className={'due w-' + w}><Icon n={w === 'late' ? 'flag' : w === 'today' ? 'sun' : 'clock'} />{tr(WHEN[w])}</span>
/** A long list shows its first rows, and an arrow opens the rest. Two hidden rows are not worth an arrow. `on` is the row somebody works with, so it is never hidden. */
export function Rest({ children, n = 4, on, li }: { children: ReactNode; n?: number; on?: string; li?: boolean }) {
  const [open, set] = useState(false), l = Children.toArray(children), was = useRef([l.length, S.snapshot()])
  // Something was written down and the list grew: open it, so nobody looks for the new row. A wider filter alone does not open it.
  useEffect(() => { const [k, v] = was.current; if (l.length > k && S.snapshot() !== v) set(true); was.current = [l.length, S.snapshot()] })
  if (l.length <= n + 2) return <>{l}</>
  const all = open || (!!on && l.slice(n).some((x) => typeof x === 'object' && 'key' in x && String(x.key).endsWith('$' + on)))
  const b = <button type="button" className={'rest' + (all ? ' up' : '')} aria-expanded={all} onClick={() => set(!all)}>{all ? tr('Show fewer') : tr('Show all {0}', l.length)}<Icon n="down" /></button>
  return <>{all ? l : l.slice(0, n)}{li ? <li className="restli">{b}</li> : b}</>
}
/** Name and value pairs. An empty value is not shown. */
export const Info = ({ rows }: { rows: [string, ReactNode][] }) => <dl className="info">{rows.filter(([, v]) => v !== '' && v != null).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
