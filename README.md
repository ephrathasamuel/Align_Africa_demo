# alignAfrica, field sessions to partner report

Website demo for the Future4Binti pilot. The front page follows the 39 people of one sample session from Afambo to Addis Ababa on a simplified drawn map (positions in src/map.ts, not an official map). After sign in there is no header: the pages stand in a list at the side, on a phone in a bar at the bottom. Colours follow the official logo, --main and --red in src/index.css.

Everything runs in the browser with sample names and numbers. Nothing is sent anywhere, and there is no server yet. What that means is listed under Works here, and official system.

## Open it
Double click `Start demo.cmd`, or run `npm install` and `npm run dev`.

## Pages
* Front page: the story, moved by scrolling
* Sign in: choose an office, then touch one of 36 sample people, no password. Accounts that can change numbers, money or access show a second step with a six digit code, and the phone with the code stands beside it
* My day: the first thing to do, then the rest, and every tool in plain words. The same first page for everybody
* Community mobilizer: sessions, counting by touch, questions, groups, ready answers, activity report, places
* Project coordinator: sessions by step or on the map, questions with who asked, where and how many, team, work plan, places, partners
* MERL officer: check numbers, paper check, targets, quality of the numbers
* Finance officer: budget with a forecast, payments, cost of a session and of a person
* Reporting lead: report, what is missing and who has it, partners
* Programme director: overview of all programmes and regions, access to decide, security, report, questions, targets, budget, pilot results, activity
* IT administrator: people and invitations, security and incidents, connections, size and speed, agreements before real use, languages, copy of the data, activity
* Everybody: messages, agreed actions, help, and Find (Ctrl and K)
* Executive director: the Executive office with decisions, regions, late work and a form to give work. The parts can be moved or hidden. Reads every desk, and changes the work of another desk only after stepping in with a reason, for one hour
* Regional coordinators, project officers and field workers: tasks, their own region, who works where
* Programme manager, MERL manager, finance manager, communications, gender and inclusion, training, logistics, board member: the pages their work needs
* Everybody except the board: Tasks, regions, who works where
* Phone and office together: `#/live`, with an eight step guide

## Works here, and official system
Works in the browser now:
* Six digit codes, automatic sign out, a rest after five wrong codes (src/guard.ts, src/org.ts)
* Access that can change numbers, money or accounts needs the director as well as IT. Access can have a last day
* An activity list where every line is sealed with the line before it, so a change shows
* A copy of everything, locked with a password (AES-GCM 256)
* Incidents with the 72 hours of the Ethiopian data law. A lawyer must confirm the rules
* An overview with filters, a table and a file for Excel. Programmes B and C are made up (src/many.ts)
* Test files for DHIS2, IATI and Excel, and a check of rows from Kobo. Nothing is sent, and the codes are samples
* A speed test with up to 100,000 made up sessions

Needs the official system, with a server:
* Real passwords and company sign in. In this demo whoever has the browser can read and change its data
* Encryption of stored data, tested backups, and storage where the law asks
* Real connections with partner systems, after they are agreed
* A test by outside security experts, and watching day and night

## Adding data

The button Add lists everything a person may write down: tasks, finished work that nobody planned, groups, questions, sessions, places, answers, payments, budget lines, partners, people, districts and kinds of work. Nobody sees a form they have no right to use. The forms are in src/adding.tsx, the rules in src/tools.ts, src/work.ts and src/store.ts.

## Regions, staff and tasks
* Rules in src/work.ts. A person sees the region or district they work in. The head office sees all regions
* The five regions are named on alignafrica.org. Their work, offices, people and numbers here are samples
* Work goes down the line only. Somebody else always checks finished work that counts people
* The phone app knows six jobs and stops at any other, so the larger team is kept by the website only

## Without a signal
* After the first visit the site opens without a signal (public/sw.js). Tasks and session numbers written then wait on the device and go out when the signal returns
* In this demo there is no server, so sending means moving into the record of the same browser

## Languages
* English, and a draft in Amharic that needs a native reader (src/amharic*.json). The front page and the partner report are in English only.
* Afar is a machine draft of about 1,750 sentences, checked by translating it back. What failed the check stays in English. A native speaker must read it before real use, and can correct the first words on the page Languages.
* What people wrote, and the ready answers about health and law, stay as they were written.

## Commands
`npm test` checks the rules, `npm run build` makes `dist`. On Vercel choose Vite, the settings fill in by themselves.

## Good to know
* `public/phone` is the built phone app. Its source is in the align-africa-demo project.
* Records that only the website has (groups, questions, answers, places, actions, targets, budget) are in src/desk.ts and src/tools.ts, under their own key.
* The website and the phone app share one record in the browser, so keep the rules in `src/store.ts` and the phone app the same.
* Fonts: Geist and Noto Sans Ethiopic, both under the SIL Open Font License.
