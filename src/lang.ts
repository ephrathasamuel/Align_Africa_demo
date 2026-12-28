// English, Amharic and Afar. Amharic is a draft of ours. Afar words are only shown when a native speaker has written them
// on the page Languages, nothing is invented here.
import * as S from './store'
import phone from './amharic.json'
import desk from './amharic-desk.json'
import panels from './amharic-panels.json'

export type Lang = 'en' | 'am' | 'aa'
export const LANGS: { id: Lang; name: string; short: string }[] = [{ id: 'en', name: 'English', short: 'EN' }, { id: 'am', name: 'አማርኛ', short: 'አማ' }, { id: 'aa', name: 'Qafar af', short: 'QA' }]
const KEY = 'align_web_lang', PHONE = 'flutter.align_lang', words: Record<string, string> = { ...phone, ...desk, ...panels }
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
let now: Lang = ((v) => (v === 'en' || v === 'am' || v === 'aa' ? v : get(PHONE) === '"am"' ? 'am' : 'en'))(get(KEY))
export const chosen = () => now
/** The front page is written in English only, so the choice counts from the sign in page on. */
export const lang = (): Lang => (/^#\/[a-z]/.test(typeof location === 'undefined' ? '' : location.hash) ? now : 'en')
export function setLang(l: Lang) {
  now = l; found.clear()
  try { localStorage.setItem(KEY, l); localStorage.setItem(PHONE, JSON.stringify(l === 'am' ? 'am' : 'en')) } catch { /* the choice lasts for this visit */ }
  dispatchEvent(new Event('spoken'))
}
// Sentences with a gap, such as "Due {0}". The longest one that fits wins.
const gaps = Object.keys(words).filter((k) => /\{\d\}/.test(k) && k.replace(/\{\d\}/g, '').replace(/[^a-zA-Z]/g, '').length > 4 || k === '{0}, {1}, site {2}' || k === '{0}, on {1}').sort((a, b) => b.replace(/\{\d\}/g, '').length - a.replace(/\{\d\}/g, '').length)
  .map((k) => ({ k, at: [...k.matchAll(/\{(\d)\}/g)].map((m) => +m[1]), re: new RegExp('^' + k.split(/\{\d\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$', 's') }))
/** "26 Dec" inside a sentence: the year that lies closest to today. */
function ethDay(d: number, m: string) {
  const n = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(m); if (n < 0) return null
  const t = Date.now(), y = new Date(t).getFullYear(), best = [y - 1, y, y + 1].map((x) => new Date(x, n, d)).sort((a, b) => Math.abs(+a - t) - Math.abs(+b - t))[0]
  return S.etDate(S.iso(best))
}
const found = new Map<string, string | null>()
function amharic(en: string, deep = 0): string | null {
  if (words[en]) return words[en]
  const date = /^(\d{1,2}) ([A-Z][a-z]{2})$/.exec(en); if (date) return ethDay(+date[1], date[2])
  if (found.has(en)) return found.get(en)!
  let out: string | null = null
  for (const g of gaps) { const m = g.re.exec(en); if (!m) continue; out = words[g.k]; g.at.forEach((n, i) => { out = out!.replaceAll(`{${n}}`, (deep < 3 && amharic(m[i + 1], deep + 1)) || m[i + 1]) }); break }
  found.set(en, out); return out
}
const miss = (en: string) => { const l = (globalThis as { alignMiss?: Set<string> }).alignMiss; if (l && /[a-z]{2}/.test(en) && !/[\u1200-\u137f]/.test(en)) l.add(en) }
export function tr(en: string, ...a: (string | number)[]) {
  const l = lang(); let s = en
  if (l === 'aa') s = S.desk.words[en] ?? en
  if (l === 'am') { const x = amharic(en); if (x === null) miss(en); else s = x }
  a.forEach((v, i) => { s = s.replaceAll(`{${i}}`, String(typeof v === 'string' && l === 'am' ? amharic(v) ?? v : typeof v === 'string' && l === 'aa' ? S.desk.words[v] ?? v : v)) }); return s
}
/** One or many: many('1 question waits', '{0} questions wait', n) */
export const many = (one: string, more: string, n: number) => tr(n === 1 ? one : more, n)
export const day = (d: string | Date) => (lang() === 'am' ? S.etDate(typeof d === 'string' ? d : S.iso(d)) : S.short(d))
export const longDay = (d: string | Date) => (lang() === 'am' ? `${day(d)}፣ ${S.ethiopian(typeof d === 'string' ? S.when(d) : d)[0]}` : S.long(d))
export const time = (d: string) => (lang() === 'am' ? `${day(d)}፣ ${S.stamp(d).slice(-5)}` : S.stamp(d))
/** The words that open every desk. When these exist in Afar, a mobilizer can already find the way. */
export const FIRST_WORDS = ['My day', 'My sessions', 'Count people', 'Groups', 'Questions', 'Answers', 'My report', 'Messages', 'Help', 'Start here', 'Then', 'Late', 'Today', 'Soon', 'Yes', 'No', 'Women', 'Girls', 'Men', 'Boys', 'Total attendance', 'Of these, women and girls', 'Did the session take place?', 'Send for review', 'Write the numbers', 'What did they say?', 'Send', 'Save', 'Back', 'Sign out']
