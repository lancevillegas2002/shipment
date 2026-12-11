# Ratrix Activity #2 — Lance Villegas

Complete standalone React/Vite frontend. Node.js 18+ (20+ recommended).

## Run

```bash
npm install
npm run dev
```
Open the localhost URL Vite prints. For a production build: `npm run build`. Run pure business-logic tests with `npm test`.

## Modules
- Clients: create, edit, search, delete. Client deletion is blocked when custom rate tables exist.
- Publish Rates: global rate tables, reusable route/bracket editor.
- Custom Rates: identical editor with required client assignment.
- Shipping Calculator: client → rate type → rate table → origin → destination → weight. Dependent selections and result reset on changes.

The application starts with no clients or rate tables. New rate forms have empty route and rate inputs, with the standard editable weight brackets retained. All changes are stored in browser localStorage under `ratrix-activity-2-empty-v1`, a new key that does not load or delete data from the previous version. Clear this new key to start over. This is a frontend demonstration, not a shared database or access-control system. PSGC API supplies searchable provinces and cities; previously saved locations remain available if it fails. Test fixtures are used only by automated tests and never loaded into the application.

Pricing: use Math.round for bracket identification only; multiply actual unrounded weight by the selected route's rate, except fixed-charge brackets in minimum-fixed tables. Strict actual weight maximum retained. New brackets add 250 kg and increase the latest per-kg rate by 25%. Rate table names are unique per scope. No additional freight fees included.
