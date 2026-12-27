import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import * as S from './store'
import words from './amharic.json'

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
  return <button className="icon" onClick={() => setDark(!d)} aria-label={d ? 'Switch to light mode' : 'Switch to dark mode'}><svg viewBox="0 0 24 24" aria-hidden="true">{d ? <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" /></> : <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" />}</svg></button>
}
const ICON: Record<string, string> = { field: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z', sessions: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7M9 15l2 2 4-4', my: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7M9 15l2 2 4-4', review: 'M4 6h9M4 12h6M4 18h6M13 15.5l3 3 5-6', report: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', partners: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.500 11a2.500 2.500 0 1 0 0-5M2.500 19a5.500 5.500 0 0 1 11 0M16 14a5 5 0 0 1 5.500 5', pilot: 'M4 20V4M4 20h16M8 15l4-5 3 3 5-7', people: 'M8 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 10h9M18 10v4M15 10v3', safe: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4', log: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4M12 8v4.500l3 2', talk: 'M4 5h16v11H11l-4 4v-4H4z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', flag: 'M12 7v6.5M12 17v.2', send: 'M5 12h14M13 6l6 6-6 6', exit: 'M14 4h5v16h-5M4 12h10M10 8l4 4-4 4' }
export const Icon = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="ic"><path d={ICON[n]} /></svg>

// ---- a session: its number, in the shape and colour of its state
export function Num({ s, size = 40 }: { s: S.Session; size?: number }) {
  const st = S.statusOf(s)
  return <svg className={`num st-${st}`} width={size} height={size} viewBox="0 0 52 52" aria-hidden="true"><rect className="b" x="2" y="2" width="48" height="48" rx="17" />{st === 'review' && <path className="f" d="M2.6 37h46.8A17 17 0 0 1 33 50H19A17 17 0 0 1 2.6 37z" />}<text x="26" y={st === 'review' ? 29 : 32} textAnchor="middle">{S.num(s)}</text></svg>
}
export const State = ({ st }: { st: S.Status }) => <span className={`state st-${st}`}>{S.STATUS[st]}</span>
export const Wait = ({ text }: { text: string }) => <div className="wait" role="status"><i /><span>{text}</span></div>

// ---- messages, dialogs, fields
let shout: (t: string) => void = () => {}
export const toast = (t: string) => shout(t)
export const run = (no: string | null, yes: string) => { toast(no ?? yes); return !no }
export function Toast() { const [t, set] = useState({ t: '', k: 0 }); useEffect(() => { shout = (x) => set((o) => ({ t: x.replace(/\.\.$/, '.'), k: o.k + 1 })) }, []); useEffect(() => { if (!t.t) return; const h = setTimeout(() => set((o) => ({ t: '', k: o.k })), 4500); return () => clearTimeout(h) }, [t.k]); return <div className="toasts" role="status" aria-live="polite">{t.t && <div key={t.k}>{t.t}</div>}</div> }
export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => { if (e.target === ref.current) close() }}><div className="dlg"><div className="dlgtop"><h2>{title}</h2><button className="icon" onClick={close} aria-label="Close"><Icon n="close" /></button></div>{children}</div></dialog>
}
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
export const Bad = ({ t }: { t: string }) => <p className="bad" role="alert">{t}</p>
export function Pick<T extends string>({ items, value, set, label, text }: { items: readonly T[]; value: T; set: (v: T) => void; label: string; text?: (v: T) => string }) { return <div className="pick" role="group" aria-label={label}>{items.map((x) => <button type="button" key={x} aria-pressed={x === value} onClick={() => set(x)}>{text ? text(x) : x}</button>)}</div> }

// ---- English and Amharic for the field officer
export const amharicOn = () => { try { return JSON.parse(localStorage.getItem('flutter.align_lang') ?? '"en"') === 'am' } catch { return false } }
import desk from './amharic-desk.json'
const extra: Record<string, string> = desk
export function tr(en: string, ...a: (string | number)[]) { let s = amharicOn() ? (words as Record<string, string>)[en] ?? extra[en] ?? en : en; a.forEach((v, i) => { s = s.replaceAll(`{${i}}`, String(v)) }); return s }
export const trDay = (d: string) => (amharicOn() ? S.etDate(d) : S.short(d))
export const trPlace = (s: S.Session) => tr('{0}, site {1}', tr(s.woreda), s.site)
const KIND: Record<string, string> = { plan: 'Session assigned', sent: 'Update sent', question: 'Question from the reviewer', answer: 'Answer', approved: 'Approved', reopened: 'Approval removed', reminder: 'Reminder' }
export const Story = ({ s }: { s: S.Session }) => <ol className="story">{s.story.map((l, i) => <li key={i} className={'k-' + l.kind}><b>{tr(KIND[l.kind] ?? l.kind)}</b><span>{S.personName(l.by)}, {S.stamp(l.at)}</span><p>{l.text}</p></li>)}</ol>
