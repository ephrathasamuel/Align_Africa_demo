# alignAfrica, field sessions to partner report

Website demo for the Future4Binti pilot. The front page follows the 39 people of one sample session from Afambo to Addis Ababa on a simplified drawn map (positions in src/map.ts, not an official map). Every page after sign in uses the same map as its heading. Colours follow the official logo, --main and --red in src/index.css.

Everything runs in the browser with sample names and numbers. Nothing is sent anywhere, and there is no server, encryption or backup yet.

## Open it
Double click `Start demo.cmd`, or run `npm install` and `npm run dev`.

## Pages
* Front page: the story, moved by scrolling
* Sign in: touch one of nine sample people, no password
* Community mobilizer: sessions, groups, community feedback, activity report (English and draft Amharic, needs a native reader)
* Project coordinator: map overview, work plan, answers to the community, sessions, partners
* MERL officer: review, paper check, targets
* Finance officer: budget next to time passed, payments
* Reporting lead: report, what is missing before it goes, partners
* Programme director: what needs a decision today, progress, pilot results
* IT administrator: access, safeguarding agreements, activity
* Talk: conversations for the team, the report and each session
* Phone and office together: `#/live`, with an eight step guide

## Commands
`npm test` checks the rules, `npm run build` makes `dist`. On Vercel choose Vite, the settings fill in by themselves.

## Good to know
* `public/phone` is the built phone app. Its source is in the align-africa-demo project.
* Records that only the website has (groups, feedback, targets, budget) are in src/desk.ts and src/tools.ts, under their own key.
* The website and the phone app share one record in the browser, so keep the rules in `src/store.ts` and the phone app the same.
* Fonts: Geist and Noto Sans Ethiopic, both under the SIL Open Font License.
