/**
 * Fictional hospital configuration for the Mira front-desk demonstration.
 * Replace the profile with verified hospital information before any pilot.
 * The assistant is administrative only; this module does not provide clinical
 * triage, medical advice, emergency dispatch, or access to patient records.
 */
export const HOSPITAL_PROFILE = Object.freeze({
  name: 'Mira Community Hospital (Demo)',
  category: 'hospital front-desk and outpatient administration demo',
  address: 'Demo address — replace with the hospital’s verified address before deployment',
  outpatientHours: 'Monday–Saturday, 8:00 AM–5:00 PM; closed Sundays',
  visitingHours: 'Not configured in this demo. Offer a staff follow-up for visitor information.',
  emergencyInformation: 'Mira is not an emergency service and cannot assess emergencies. Contact local emergency services or go to the nearest emergency department.',
  departments: Object.freeze([
    Object.freeze({ name: 'General Medicine', minutes: 30 }),
    Object.freeze({ name: 'Cardiology', minutes: 30 }),
    Object.freeze({ name: 'Pediatrics', minutes: 30 }),
    Object.freeze({ name: 'Orthopedics', minutes: 30 }),
    Object.freeze({ name: 'Dermatology', minutes: 30 }),
    Object.freeze({ name: 'ENT', minutes: 30 }),
    Object.freeze({ name: 'Obstetrics & Gynecology', minutes: 30 }),
    Object.freeze({ name: 'Ophthalmology', minutes: 30 }),
    Object.freeze({ name: 'Dental', minutes: 30 })
  ])
});

export const OUTPATIENT_OPEN_MINUTES = 8 * 60;
export const OUTPATIENT_CLOSE_MINUTES = 17 * 60;

export function findDepartment(value) {
  const name = String(value ?? '').trim().toLocaleLowerCase();
  if (!name) return null;
  return HOSPITAL_PROFILE.departments.find((department) => department.name.toLocaleLowerCase() === name) || null;
}

/** Build 30-minute start-time choices, considering only bookings in this department. */
export function buildAvailableSlots({
  date,
  today,
  nowMinutes,
  existingBookings = [],
  department,
  closed = false
}) {
  if (!department || closed) return [];
  const earliest = date === today
    ? Math.ceil((nowMinutes + 30) / 30) * 30
    : OUTPATIENT_OPEN_MINUTES;
  const slots = [];

  for (let minutes = Math.max(OUTPATIENT_OPEN_MINUTES, earliest);
    minutes + department.minutes <= OUTPATIENT_CLOSE_MINUTES;
    minutes += 30) {
    const end = minutes + department.minutes;
    const overlaps = existingBookings.some((booking) => {
      const [hour, minute] = String(booking.time).split(':').map(Number);
      if (!Number.isFinite(hour) || !Number.isFinite(minute)) return false;
      const bookedStart = hour * 60 + minute;
      const bookedEnd = bookedStart + Number(booking.duration_minutes || department.minutes);
      return minutes < bookedEnd && end > bookedStart;
    });
    if (!overlaps) {
      slots.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
    }
  }
  return slots;
}

/** Store only a broad administrative category, never free-form health details. */
export function normalizeCallbackCategory(value) {
  const text = String(value ?? '').toLocaleLowerCase();
  if (/appointment|booking|schedule|reschedul/.test(text)) return 'Appointment assistance';
  if (/bill|billing|payment|insurance|cashless|account/.test(text)) return 'Billing or administration';
  if (/record|report|document|result|certificate/.test(text)) return 'Medical records request';
  if (/staff|human|person|speak|doctor|clinician|nurse/.test(text)) return 'Speak with hospital staff';
  return 'Other administrative request';
}
