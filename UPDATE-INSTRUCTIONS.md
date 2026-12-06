# Mira v0.5.0 update instructions

This is an incremental visual update from Mira v0.4.0. It changes the Home layout from an inset voice card to a full-bleed voice experience and changes the dark palette from purple-tinted surfaces to neutral graphite with purple accents. The hospital administration logic, database schema, and voice service integration are not changed.

## Files to replace

- `package.json`
- `public/index.html`
- `public/app.js`
- `public/styles.css`
- `README.md`
- `public/README.md`
- `PRODUCT_BRIEF.md`

## Files to add

- `UPDATE-INSTRUCTIONS.md` (this file)

## Preserve these files and folders

- `.env` — keep in the project root, beside `server.mjs` and `package.json`.
- `.env.example`
- `.gitignore`
- `server.mjs`
- `hospital-config.mjs`
- `transcript-buffer.mjs`
- `tests/`
- `data/mira.sqlite` — back it up and keep it to preserve existing bookings, calls, and follow-ups.

The incremental ZIP intentionally excludes `.env`, `data/`, server code, hospital configuration, and tests. Extract it into the parent directory of the existing `mira-voice-desk` folder and allow file replacement.

## Run the update

From a terminal in the project root:

```bash
npm install
npm test
npm start
```

The server continues to load `.env` explicitly from its own project directory, not from `tests/` or the terminal's current working directory. You do not need to move or recreate `.env`.

## Theme behavior

- The Home assistant now fills the available page width and height below the top toolbar. There is no inset boundary, separate background card, border, rounded outer frame, or shadow around the voice experience.
- Dark mode uses graphite/gray-black as the primary surface, with purple for the orb, primary action, active states, and highlights.
- Light mode remains available.
- New installations default to dark mode. An explicit theme preference already saved in the browser is respected. Use the top-right theme control to switch modes.

## Data and safety

The server and SQLite schema are unchanged. Back up `data/mira.sqlite` before testing as a normal precaution. Continue to use fictional names and phone numbers only. Mira remains an administrative hospital demonstration, not a clinical or emergency service. Do not use real patient data or protected health information.
