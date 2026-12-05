import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateRotationStatus,
  formatIstDateDisplay,
  formatIstTimeDisplay,
  parseIstDateTimeToMs,
  validateRotationSchedule,
} from './rotationLogic';

test('parseIstDateTimeToMs accurately converts Asia/Kolkata (UTC+05:30) to UTC epoch ms', () => {
  // 2026-12-05 05:30 IST == 2026-12-05 00:00 UTC
  const ms = parseIstDateTimeToMs('2026-12-05', '05:30');
  assert.equal(ms, Date.UTC(2026, 11, 5, 0, 0, 0));

  // Invalid calendar dates like Feb 30 must return null
  assert.equal(parseIstDateTimeToMs('2026-02-30', '10:00'), null);
  assert.equal(parseIstDateTimeToMs('', '10:00'), null);
  assert.equal(parseIstDateTimeToMs('2026-12-05', '25:00'), null);
});

test('evaluateRotationStatus returns RED (रोटेशन बंद आहे) when schedule is unconfigured', () => {
  const res = evaluateRotationStatus({ startDate: '', startTime: '', endDate: '', endTime: '' });
  assert.equal(res.isConfigured, false);
  assert.equal(res.isActive, false);
  assert.equal(res.state, 'unconfigured');
  assert.equal(res.statusText, 'रोटेशन बंद आहे');
});

test('evaluateRotationStatus returns GREEN (रोटेशन सुरू आहे) only between IST start and end inclusive', () => {
  const schedule = {
    startDate: '2026-12-05',
    startTime: '06:00',
    endDate: '2026-12-10',
    endTime: '18:00',
  };

  // 1 minute before start (05:59 IST) => RED
  const beforeMs = parseIstDateTimeToMs('2026-12-05', '05:59')!;
  const before = evaluateRotationStatus(schedule, beforeMs);
  assert.equal(before.isActive, false);
  assert.equal(before.state, 'inactive');
  assert.equal(before.statusText, 'रोटेशन बंद आहे');

  // Exact start (06:00 IST) => GREEN
  const atStartMs = parseIstDateTimeToMs('2026-12-05', '06:00')!;
  const atStart = evaluateRotationStatus(schedule, atStartMs);
  assert.equal(atStart.isActive, true);
  assert.equal(atStart.state, 'active');
  assert.equal(atStart.statusText, 'रोटेशन सुरू आहे');

  // Middle of rotation => GREEN
  const midMs = parseIstDateTimeToMs('2026-12-07', '12:30')!;
  const mid = evaluateRotationStatus(schedule, midMs);
  assert.equal(mid.isActive, true);
  assert.equal(mid.statusText, 'रोटेशन सुरू आहे');

  // 1 minute after end (18:01 IST) => RED
  const afterMs = parseIstDateTimeToMs('2026-12-10', '18:01')!;
  const after = evaluateRotationStatus(schedule, afterMs);
  assert.equal(after.isActive, false);
  assert.equal(after.state, 'inactive');
  assert.equal(after.statusText, 'रोटेशन बंद आहे');
});

test('validateRotationSchedule rejects end before start and accepts clearing schedule', () => {
  // All empty is allowed (resets schedule to unconfigured RED)
  assert.equal(
    validateRotationSchedule({ startDate: '', startTime: '', endDate: '', endTime: '' }),
    null
  );

  // End before start must fail
  const err = validateRotationSchedule({
    startDate: '2026-12-10',
    startTime: '18:00',
    endDate: '2026-12-05',
    endTime: '06:00',
  });
  assert.ok(err && err.length > 0);

  // Valid schedule passes
  assert.equal(
    validateRotationSchedule({
      startDate: '2026-12-05',
      startTime: '06:00',
      endDate: '2026-12-10',
      endTime: '18:00',
    }),
    null
  );
});

test('formatIstDateDisplay and formatIstTimeDisplay format IST values cleanly', () => {
  assert.equal(formatIstDateDisplay('2026-12-05'), '05/12/2026');
  assert.equal(formatIstDateDisplay(''), 'निश्चित केलेले नाही');
  assert.equal(formatIstTimeDisplay('06:30'), 'सकाळी 06:30 AM');
  assert.equal(formatIstTimeDisplay('18:00'), 'सायंकाळी 06:00 PM');
});
