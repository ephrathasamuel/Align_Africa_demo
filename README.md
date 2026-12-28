# alignAfrica, field sessions to partner report

Website demo for the Future4Binti pilot. The front page follows the 39 people of one sample session from Afambo to Addis Ababa on a simplified drawn map (positions in src/map.ts, not an official map). After sign in there is no header: the pages stand in a list at the side, on a phone in a bar at the bottom. Colours follow the official logo, --main and --red in src/index.css.

Everything runs in the browser with sample names and numbers. Nothing is sent anywhere, and there is no server, encryption or backup yet.

## Open it
Double click `Start demo.cmd`, or run `npm install` and `npm run dev`.

## Pages
* Front page: the story, moved by scrolling
* Sign in: touch one of nine sample people, no password
* My day: the first thing to do, then the rest, and every tool in plain words. The same first page for everybody
* Community mobilizer: sessions, counting by touch, questions, groups, ready answers, activity report, places
* Project coordinator: sessions by step or on the map, questions with who asked, where and how many, team, work plan, places, partners
* MERL officer: check numbers, paper check, targets, quality of the numbers
* Finance officer: budget with a forecast, payments, cost of a session and of a person
* Reporting lead: report, what is missing and who has it, partners
* Programme director: report, questions, targets, budget, pilot results, activity
* IT administrator: access, agreements before real use, languages, copy of the data, activity
* Everybody: messages, agreed actions, help, and Find (Ctrl and K)
* Phone and office together: `#/live`, with an eight step guide

## Languages
* English, and a draft in Amharic that needs a native reader (src/amharic*.json). The front page and the partner report are in English only.
* Afar is a machine draft of about 1,000 sentences, checked by translating it back. What failed the check stays in English. A native speaker must read it before real use, and can correct the first words on the page Languages.
* What people wrote, and the ready answers about health and law, stay as they were written.

## Commands
`npm test` checks the rules, `npm run build` makes `dist`. On Vercel choose Vite, the settings fill in by themselves.

## Good to know
* `public/phone` is the built phone app. Its source is in the align-africa-demo project.
* Records that only the website has (groups, questions, answers, places, actions, targets, budget) are in src/desk.ts and src/tools.ts, under their own key.
* The website and the phone app share one record in the browser, so keep the rules in `src/store.ts` and the phone app the same.
* Fonts: Geist and Noto Sans Ethiopic, both under the SIL Open Font License.
