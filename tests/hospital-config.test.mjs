import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOSPITAL_PROFILE,
  findDepartment,
  buildAvailableSlots,
  normalizeCallbackCategory
} from '../hospital-config.mjs';

test('hospital demo profile is explicitly administrative and contains configured departments', () => {
  assert.match(HOSPITAL_PROFILE.name, /Demo/);
  assert.match(HOSPITAL_PROFILE.emergencyInformation, /cannot assess emergencies/i);
  assert.ok(HOSPITAL_PROFILE.departments.length >= 5);
  assert.equal(findDepartment('cardiology')?.name, 'Cardiology');
  assert.equal(findDepartment('Haircut'), null);
});

test('outpatient slots use 8 AM to 5 PM and include the last valid start', () => {
  const department = findDepartment('General Medicine');
  const slots = buildAvailableSlots({
    date: '2026-12-07', today: '2026-12-06', nowMinutes: 0,
    existingBookings: [], department
  });
  assert.equal(slots[0], '08:00');
  assert.equal(slots.at(-1), '16:30');
  assert.ok(!slots.includes('17:00'));
});

test('availability conflicts are isolated to the selected department by caller query', () => {
  const department = findDepartment('Cardiology');
  const slots = buildAvailableSlots({
    date: '2026-12-07', today: '2026-12-06', nowMinutes: 0,
    existingBookings: [{ time: '08:00', duration_minutes: 30 }], department
  });
  assert.ok(!slots.includes('08:00'));
  assert.ok(slots.includes('08:30'));
});

test('same-day slots start at least thirty minutes from now', () => {
  const department = findDepartment('Pediatrics');
  const slots = buildAvailableSlots({
    date: '2026-12-06', today: '2026-12-06', nowMinutes: 9 * 60 + 1,
    existingBookings: [], department
  });
  assert.equal(slots[0], '10:00');
});

test('callback storage collapses free text into non-clinical administrative categories', () => {
  assert.equal(normalizeCallbackCategory('Need help with appointment timing'), 'Appointment assistance');
  assert.equal(normalizeCallbackCategory('I have a billing question'), 'Billing or administration');
  assert.equal(normalizeCallbackCategory('Please discuss my lab report'), 'Medical records request');
  assert.equal(normalizeCallbackCategory('I need to speak to a doctor'), 'Speak with hospital staff');
  assert.equal(normalizeCallbackCategory('some arbitrary text with symptoms'), 'Other administrative request');
});
