# Mira — Hospital Voice Front Desk (v0.5.0)

Mira is a multilingual, voice-first **hospital administration demo**. A caller can speak naturally to ask about configured hospital information, check routine outpatient availability by department, book an appointment after a verbal read-back, find an appointment using its booking reference plus matching contact phone number, prepare a cancellation, or request a staff follow-up.

> **Demo and safety boundary:** This is a fictional hospital configuration. Do not use real patient data, protected health information, symptoms, diagnoses, medical history, prescriptions, test results, insurance details, or real patient contact information. Mira is not a clinician, triage service, or emergency dispatcher. It must not provide medical advice, assess symptoms, interpret test results, or decide urgency. For an emergency, contact local emergency services or go to the nearest emergency department.

## What changed in v0.5.0

- Reworked Home into a full-bleed, edge-to-edge voice experience beneath the top toolbar. The assistant is no longer inside a separately framed card: no inset boundary, outer border, rounded frame, background panel, or panel shadow.
- Changed dark mode to use neutral gray-black/graphite as the primary surface. Purple is reserved mainly for the voice orb, primary action, active navigation, and focus highlights.
- Kept the light theme available. New installations default to dark mode; a theme choice already stored in the browser is preserved.
- Kept hospital scheduling, transcript handling, server configuration, and database behavior unchanged.

## Visual design

Home fills the page below the top toolbar. The live transcript remains an optional utility drawer, and workspace navigation remains available through the hidden navigation drawer. The theme toggle remains in the top-right toolbar.

## Previous changes in v0.4.0

- Added a persistent light/dark appearance toggle (revised in v0.5.0 to default to dark mode on new installations).
- Replaced the sample salon configuration with the fictional **Mira Community Hospital (Demo)**.
- The configured outpatient departments are General Medicine, Cardiology, Pediatrics, Orthopedics, Dermatology, ENT, Obstetrics & Gynecology, Ophthalmology, and Dental.
- Demo outpatient hours are Monday–Saturday, 8:00 AM–5:00 PM, closed Sundays. These are fictional defaults and must be replaced with verified local schedules before any pilot.
- Appointment availability is isolated by department. A Cardiology booking no longer blocks a General Medicine slot at the same time.
- Appointment lookup now requires both a booking reference and matching contact phone number. Phone-network caller ID is treated as a contact signal, not proof of identity.
- Staff follow-up reasons are normalized to broad administrative categories so free-form clinical detail is not saved in the callback reason field.
- The app retains the existing SQLite schema to preserve the user's local data. The legacy `service` column now stores the department name for new hospital appointments.

## Technology

- Node.js 22.5 or newer
- Express 5
- Google Gen AI SDK with Gemini Live
- Twilio Programmable Voice and bidirectional Media Streams (optional)
- SQLite via Node's `node:sqlite`
- Browser microphone capture and Web Audio playback

## Setup

1. Install Node.js 22.5 or newer.
2. Extract the project.
3. Create `.env` in the **project root**, beside `server.mjs` and `package.json`. Do not place `.env` inside `tests/`.
4. Copy the values from `.env.example` and add your Gemini API key.
5. Install dependencies and start Mira:

```bash
npm install
npm test
npm start
```

6. Open `http://localhost:3000`.

The server explicitly loads `.env` from the directory containing `server.mjs`; its behavior does not depend on the terminal's current working directory.

### Environment variables

```env
GEMINI_API_KEY=replace_me
GEMINI_LIVE_MODEL=gemini-3.8-live
GEMINI_LIVE_VOICE=Sulafat
BUSINESS_TIME_ZONE=Asia/Kolkata
PORT=3000

# Optional phone integration
PUBLIC_BASE_URL=
TWILIO_AUTH_TOKEN=

# Strongly recommended for any shared deployment; required in production
ADMIN_TOKEN=
MAX_ACTIVE_SESSIONS=4
```

Set `BUSINESS_TIME_ZONE` to the hospital's actual IANA time-zone name before testing schedules. The example default is not a statement about a real hospital.

## Demo hospital profile

The editable demo profile is in `hospital-config.mjs`:

| Setting | Demo value |
|---|---|
| Name | Mira Community Hospital (Demo) |
| Address | Demo placeholder; not a real location |
| Outpatient hours | Monday–Saturday, 8:00 AM–5:00 PM |
| Sunday | Outpatient appointments closed |
| Visiting hours | Not configured; Mira offers a staff follow-up |
| Departments | General Medicine, Cardiology, Pediatrics, Orthopedics, Dermatology, ENT, Obstetrics & Gynecology, Ophthalmology, Dental |

Replace the values only with information verified and authorized by the actual hospital. The demo does not provide clinician rosters, room/resource capacity, holiday calendars, or department-specific clinician schedules. It assumes one appointment slot per department at a time and uses 30-minute start-time increments; this is not a real hospital scheduling model.

## What Mira can do

- Answer using only the configured hospital name, placeholder address, outpatient hours, department list, and visiting-hours status.
- Check routine outpatient appointment availability in the selected department.
- Stage and book an appointment only after reading back the details and receiving explicit verbal confirmation.
- Find an appointment only when both booking reference and contact phone match.
- Stage and cancel an appointment only after read-back and explicit confirmation.
- Create a staff follow-up with a coarse category such as appointment assistance, billing/administration, records request, or speak with staff.

## What Mira must not do

- Diagnose, assess symptoms, triage, decide urgency, recommend treatment or medication, or interpret laboratory/imaging results.
- Collect symptom narratives, diagnoses, medication lists, medical history, date of birth, government identifiers, insurance numbers, or unnecessary health information.
- Handle emergencies or imply that an emergency request has been dispatched. It must tell callers to contact local emergency services or go to the nearest emergency department, without guessing an emergency number.
- Claim access to EHRs, lab systems, prescriptions, billing, insurance, admissions, or real clinician schedules. None are integrated.
- Promise a staff callback time.

A prompt is not a substitute for a tested clinical-safety control. The prototype is an administrative demo and must not be used to make clinical decisions.

## Patient data and privacy warning

The app asks for consent before storing call metadata and transcript text. Once consent is granted, the transcript is model-generated text from the conversation and may contain information that a caller volunteers even though Mira is instructed not to solicit it. **Use fictional test names and phone numbers only. Do not use real patient data or PHI.** Callback reasons are reduced to broad administrative categories, but the patient/contact name, phone number, booking department/date/time, and consented transcript may still be stored in the local SQLite database.

The prototype does not claim HIPAA, GDPR, PDPA, or any other regulatory compliance. Before a real hospital pilot, complete jurisdiction-specific privacy, security, procurement, clinical safety, consent, data-residency, audit, retention, access-control, and legal reviews. Integrate the hospital's approved scheduling and patient identity systems rather than relying on this SQLite demonstration database.

## Existing database compatibility

The existing SQLite schema is intentionally retained. New hospital appointments are written to the existing `bookings.service` column as the department name. Existing salon demo rows are not deleted or rewritten; the dashboard labels known salon service rows as `Legacy demo · …`. They are excluded from hospital appointment lookup/cancellation and do not block hospital department availability. Earlier call-history and staff-follow-up rows are also preserved as historical demo records. Back up `data/mira.sqlite` before testing. To create a completely clean demonstration, stop Mira, back up the database, and only then remove `data/mira.sqlite`; the server will create a new empty database on next start.

## Tests

Run:

```bash
npm test
```

The suite includes the existing transcript buffering tests plus hospital profile, department lookup, outpatient-hours boundaries, department-specific availability, same-day lead time, and callback-category normalization tests.

## Phone calls

For inbound Twilio calls, deploy behind a public HTTPS endpoint and configure `PUBLIC_BASE_URL` and `TWILIO_AUTH_TOKEN`. Keep Twilio signature validation enabled. Set a long random `ADMIN_TOKEN` before any shared deployment. Phone-network caller ID is a contact signal and is not identity proof. The current prototype is not a substitute for hospital-grade authentication or secure patient access.

## Before any real deployment

- Replace all fictional hospital details with authorized, verified configuration.
- Replace the sample SQLite scheduler with an approved, transactional hospital scheduling integration that accounts for clinicians, departments, rooms, holidays, buffers, capacity, and time zones.
- Implement real user accounts, role-based access, strong patient authentication, encryption, audit trails, backup/restore, data lifecycle controls, incident response, and privacy controls.
- Decide whether transcripts should be retained at all; if retained, provide explicit purpose, access and deletion controls.
- Add deterministic emergency escalation that has been clinically reviewed, tested across supported languages, and does not rely solely on a generative prompt.
- Test language recognition and safety with native speakers, especially code-switching, regional accents, noisy telephone audio, numbers, names, and emergency phrases.
- Integrate a staffed transfer or approved callback workflow and clearly defined response times.
- Obtain local legal, privacy, security, hospital operations, and clinical governance approval.

## Project files

- `server.mjs` — API, Gemini Live sessions, Twilio bridge, and SQLite workflows.
- `hospital-config.mjs` — fictional hospital settings, departments, outpatient scheduling helpers, and safe callback categories.
- `transcript-buffer.mjs` — incremental transcription buffer.
- `public/index.html`, `public/app.js`, `public/styles.css` — user interface and theme behavior.
- `tests/` — automated tests.
