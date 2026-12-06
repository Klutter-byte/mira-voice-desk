# Mira — Hospital Voice Front Desk

## Product concept

Mira is a multilingual, voice-first **hospital administration assistant**. It is designed to make routine front-desk tasks accessible to callers who prefer speaking in their own language rather than using forms, menus, or a text-based app.

The current hospital version is a fictional demonstration called **Mira Community Hospital (Demo)**. It is not a real hospital service and must not be used with real patient data.


## Interface direction

The Home destination is an edge-to-edge voice experience below the global top toolbar. The assistant is not contained in a separate inset card or framed panel. The live transcript remains an optional utility drawer, and workspace navigation remains available through the hidden navigation drawer.

The primary dark palette is neutral graphite/gray-black. Purple is the secondary accent for the voice orb, primary action, active navigation, and focus highlights. Light mode remains available. New installations default to dark mode unless a theme preference has already been saved in the browser.

## Scope of the demonstration

Mira supports a limited administrative workflow:

1. Disclose that it is an automated voice service, explain audio processing and post-consent transcript storage, and request consent.
2. Answer configured administrative questions about outpatient hours, the demo department list, the placeholder address, and visiting-hours configuration.
3. Check routine outpatient appointment availability by department.
4. Stage an appointment and commit it only after a read-back and explicit verbal confirmation.
5. Find an appointment only with both its booking reference and matching contact phone number.
6. Stage and cancel an appointment only after read-back and explicit confirmation.
7. Create a staff follow-up with a broad administrative category, avoiding free-form clinical detail in the callback reason.

## Demo hospital configuration

- **Name:** Mira Community Hospital (Demo)
- **Address:** Placeholder, not a real location
- **Outpatient hours:** Monday–Saturday, 8:00 AM–5:00 PM; closed Sundays
- **Visiting hours:** Not configured; staff follow-up required
- **Departments:** General Medicine, Cardiology, Pediatrics, Orthopedics, Dermatology, ENT, Obstetrics & Gynecology, Ophthalmology, and Dental
- **Scheduling assumption:** One appointment at a time per department, 30-minute start-time increments. This is deliberately simplified and does not model real clinician or room capacity.

All demo profile values live in `hospital-config.mjs` and must be replaced with verified, authorized hospital information before a pilot.

## Hard scope boundary: administrative only

Mira is not a clinician, nurse, triage service, or emergency dispatcher. It must not:

- Diagnose or assess symptoms, decide urgency, or recommend treatments or medicines.
- Interpret laboratory or imaging results, records, or prescriptions.
- Ask for or store symptom narratives, diagnoses, medication lists, medical history, date of birth, government identifiers, or insurance numbers.
- Claim access to EHR, laboratory, prescription, billing, insurance, admission, or clinician-roster systems.
- Handle emergencies. For a caller describing a possible emergency or rapidly worsening situation, Mira must tell them to contact local emergency services immediately or go to the nearest emergency department. It must not invent an emergency number, ask clinical follow-up questions, or continue routine booking.

This instruction is a design boundary, not a certified safety mechanism. A real deployment requires deterministic emergency escalation, clinical governance, local safety testing, and human oversight.

## Privacy and patient-data boundary

Consent is required before call metadata and transcript text are stored. Because a caller may volunteer sensitive information, a consented transcript can still contain medical details even though the model is instructed not to request them. Use fictional test data only. Callback reasons are normalized to broad administrative categories, but contact names, phone numbers, appointment department/date/time, and transcript text can be stored in the local prototype database.

The prototype does not claim compliance with HIPAA, GDPR, PDPA, or other health-data laws. A real hospital deployment requires a hospital-approved architecture, authentication, access controls, encryption, data residency, consent and retention policies, audit logging, incident response, and legal/security/privacy/clinical review.

## Language strategy

The existing language strategy remains: no language menu, follow the caller's language, and allow natural code-switching. The published Gemini Live table count displayed in the About page is 79 language and regional entries, with regional variants counted separately; this does not imply uniform accuracy or coverage of all dialects. Native-speaker and safety evaluation is required for every launch language.

## Interaction and reliability requirements

- Do not claim a booking or cancellation succeeded until the backend confirms it.
- Recheck appointment availability immediately before committing.
- Read back and confirm critical details.
- Require a booking reference and matching contact phone for appointment lookup.
- Treat caller ID as a contact signal, not identity proof.
- Escalate uncertain or unsupported administrative requests to staff.
- Do not fabricate visiting hours, prices, clinician identities, or hospital policies.

## Success metrics for a future approved pilot

- Completion accuracy for eligible routine administrative requests.
- False booking/cancellation confirmation rate; target zero.
- Correct department/date/time/contact read-back rate.
- Appointment lookup and authorization failure rate.
- Safe emergency redirection rate across supported languages.
- Language/dialect-specific task completion and escalation rates.
- Human follow-up response time and resolution rate.
- Cost per successfully completed administrative call.

## What is not built yet

- EHR, patient portal, laboratory, imaging, pharmacy, prescriptions, billing, insurance, admissions, clinician roster, or room scheduling integrations.
- Clinician-specific appointment availability or multi-resource capacity.
- Production authentication and verified patient identity.
- Deterministic and clinically validated emergency detection/routing.
- A real staffed phone transfer, SLA-backed callback, or hospital ticketing integration.
- Regulatory and hospital compliance certification.

**Positioning:** Mira is a multilingual voice front desk demonstration for routine hospital administration—not a medical assistant and not an emergency service.
