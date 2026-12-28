// English, Amharic and Afar. Amharic is a draft of ours. Afar is a machine draft, checked by translating it back;
// what failed that check stays in English. A word written by a native speaker on the page Languages always wins over the draft.
import * as S from './store'
import phone from './amharic.json'
import desk from './amharic-desk.json'
import panels from './amharic-panels.json'
import bigger from './amharic-bigger.json'
import team from './amharic-team.json'
import afar from './afar.json'

export type Lang = 'en' | 'am' | 'aa'
export const LANGS: { id: Lang; name: string; short: string }[] = [{ id: 'en', name: 'English', short: 'EN' }, { id: 'am', name: 'አማርኛ', short: 'አማ' }, { id: 'aa', name: 'Qafar af', short: 'QA' }]
const KEY = 'align_web_lang', PHONE = 'flutter.align_lang', words: Record<string, string> = { ...phone, ...desk, ...bigger, ...team, ...panels }
/** The Afar draft, by the English sentence. */
export const AFAR: Record<string, string> = afar
// Afar month names from the Unicode language data (CLDR)
const QUN = ['Qunxa Garablu', 'Kudo', 'Ciggilta Kudo', 'Agda Baxis', 'Caxah Alsa', 'Qasa Dirri', 'Qado Dirri', 'Liiqen', 'Waysu', 'Diteli', 'Ximoli', 'Kaxxa Garablu']
const qafarDay = (d: string | Date) => { const x = typeof d === 'string' ? S.when(d) : d; return `${x.getDate()} ${QUN[x.getMonth()]}` }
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
  return now === 'aa' ? qafarDay(best) : S.etDate(S.iso(best))
}
const found = new Map<string, string | null>()
const word = (en: string): string | undefined => (now === 'aa' ? S.desk.words[en] || AFAR[en] : words[en])
function spoken(en: string, deep = 0): string | null {
  const w = word(en); if (w) return w
  if (now === 'aa' && words[en]) return null // left in English on purpose, never half and half
  const date = /^(\d{1,2}) ([A-Z][a-z]{2})$/.exec(en); if (date) return ethDay(+date[1], date[2])
  if (found.has(en)) return found.get(en)!
  let out: string | null = null
  for (const g of gaps) { const m = g.re.exec(en); if (!m) continue; const w = word(g.k); if (!w) continue; out = w; g.at.forEach((n, i) => { out = out!.replaceAll(`{${n}}`, (deep < 3 && spoken(m[i + 1], deep + 1)) || m[i + 1]) }); break }
  found.set(en, out); return out
}
const miss = (en: string) => { const l = (globalThis as { alignMiss?: Set<string> }).alignMiss; if (l && /[a-z]{2}/.test(en) && !/[\u1200-\u137f]/.test(en)) l.add(en) }
export function tr(en: string, ...a: (string | number)[]) {
  const l = lang(); let s = en
  if (l !== 'en') { const x = spoken(en); if (x === null) miss(en); else s = x }
  a.forEach((v, i) => { s = s.replaceAll(`{${i}}`, String(typeof v === 'string' && l !== 'en' ? spoken(v) ?? v : v)) }); return s
}
/** One or many: many('1 question waits', '{0} questions wait', n) */
export const many = (one: string, more: string, n: number) => tr(n === 1 ? one : more, n)
export const day = (d: string | Date) => (lang() === 'am' ? S.etDate(typeof d === 'string' ? d : S.iso(d)) : lang() === 'aa' ? qafarDay(d) : S.short(d))
export const longDay = (d: string | Date) => (lang() === 'am' ? `${day(d)}፣ ${S.ethiopian(typeof d === 'string' ? S.when(d) : d)[0]}` : lang() === 'aa' ? `${qafarDay(d)} ${(typeof d === 'string' ? S.when(d) : d).getFullYear()}` : S.long(d))
export const time = (d: string) => (lang() === 'am' ? `${day(d)}፣ ${S.stamp(d).slice(-5)}` : lang() === 'aa' ? `${qafarDay(d)}, ${S.stamp(d).slice(-5)}` : S.stamp(d))
/** The words that open every desk. A native speaker checks these first. */
export const FIRST_WORDS = ['My day', 'My sessions', 'Count people', 'Groups', 'Questions', 'Answers', 'My report', 'Messages', 'Help', 'Start here', 'Then', 'Late', 'Today', 'Soon', 'Yes', 'No', 'Women', 'Girls', 'Men', 'Boys', 'Total attendance', 'Of these, women and girls', 'Did the session take place?', 'Send for review', 'Write the numbers', 'What did they say?', 'Send', 'Save', 'Back', 'Sign out']
