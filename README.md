# React + Vite

## Firebase setup

The root `firebase.js` initializes Firebase and exports `app`, `auth`, and
`db` (Cloud Firestore). It reads the six `VITE_FIREBASE_*` values from
`.env.local`. That file is ignored by Git; `.env.example` lists the required
variables for another checkout. Restart Vite after changing environment values.
Vite includes these client configuration values in the browser bundle; do not
put service-account keys or other server secrets in them.

In the Firebase console for `kwkinventory`:

1. Create the default Cloud Firestore database.
2. Under Authentication → Sign-in method, enable Email/Password.
   Under Authentication → Users → Add user, manually create each account
   with its email and password. The app provides sign-in only, with no sign-up form.
3. Publish the contents of `firebase.rules` in Firestore's Rules tab.
   Alternatively, with the Firebase CLI installed and signed in, run
   `firebase deploy --only firestore:rules --project kwkinventory`.

The rules allow any signed-in user to manage the shared `belts` collection and
read/create/update the `rosters/main` document. Signed-out users and other
collections are denied access. Rules are local until published; publish the
updated `firebase.rules` before using the roster pages.

The `/signin` page uses Firebase email/password authentication. Signed-out users
are redirected there; signed-in users see the belt homepage at `/` and can sign
out from the navbar. The app waits for session restoration before routing.
Students are grouped into collapsible program sections with add/edit/remove controls.
The Students tab supports editing names, programs, and current belts. Belts are
optional; existing students without a saved belt display “Not set”. Edits retain
the student ID, update the program grouping, and re-sort both views by name.
The Belts homepage displays the same roster alphabetically with name/program
and current-belt search. Stock quantities are not collected yet.
The first signed-in visit seeds `rosters/main` with the initial 22 Junior Basic
students only when the document does not exist. Changes are saved using Firestore
transactions and shared live between both pages. An empty saved roster remains
empty. Adding or removing students requires an internet connection. This simple
roster format supports up to 2,000 entries in one document.
Components in `src/components` can import `{ db, auth }` from `../../firebase.js`.
Store each belt record at `belts/{beltId}`.

Setup reference: https://firebase.google.com/docs/firestore/quickstart

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Gear log

`/gear-log` stores independent records in `gearRecords`, with no synchronization
with belt ranks, stock, orders, or promotions. On first use, the 316 rows from the
provided sheet are imported atomically from `src/data/gearLog.json`. Blank names
on continuation rows inherit the preceding name; notes and blank/TRUE/FALSE flags
are preserved. Similar names are not merged. Missing belt ranks and sizes stay
blank. The `gearImports/initial-v1` marker prevents reimporting or overwriting edits.

The Students page collects student and gear details in one form. Clicking Save
atomically saves the roster entry and a sign-up gear record with a snapshot of
the saved name, rank, and size. Nothing is written while filling in the form.
Rank and size remain hidden in Gear log and are managed on the Belts page.
The gear table and form also omit Purchased and Gifted; existing stored values are preserved.
Leaving an unsaved student form offers Save, Ignore, or Keep editing. Saving must
succeed before navigation continues. Refreshing or closing the tab uses the browser's
native unsaved-changes warning.
Gear records can also be added and edited in Gear log.
Concurrent edits to the same record are rejected with a request to reopen it.
Publish `firebase.rules` before using Gear log, including its first import.
