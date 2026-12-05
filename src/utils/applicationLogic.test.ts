import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReceiptFromApplication,
  buildWhatsAppMessage,
  computeTotalDemandArea,
  createEmptyLandRecord,
  createInitialFormData,
  extractGatNumbers,
  formatIsoToDDMMYYYY,
  generateApplicationNumber,
  getDisplayRowsForDocument,
  maskAadhaar,
  renumberLandRecords,
  toMarathiDigits,
  validateApplicationForm,
} from './applicationLogic';
import { DEFAULT_INSTITUTION_SETTINGS } from '../types/application';

test('toMarathiDigits converts ASCII digits to Devanagari numerals', () => {
  assert.equal(toMarathiDigits(1), '१');
  assert.equal(toMarathiDigits(6), '६');
  assert.equal(toMarathiDigits('25/02/2020'), '२५/०२/२०२०');
});

test('formatIsoToDDMMYYYY converts ISO dates cleanly without merging fixed dates', () => {
  assert.equal(formatIsoToDDMMYYYY('2026-12-04'), '04/12/2026');
  assert.equal(formatIsoToDDMMYYYY('1985-06-15'), '15/06/1985');
  assert.equal(formatIsoToDDMMYYYY(''), '');
});

test('maskAadhaar masks first 8 digits and preserves last 4 digits', () => {
  assert.equal(maskAadhaar('234567891234'), 'XXXX-XXXX-1234');
  assert.equal(maskAadhaar('2345 6789 1234'), 'XXXX-XXXX-1234');
});

test('computeTotalDemandArea sums hectares and carries over 100 ares into 1 hectare', () => {
  const r1 = { ...createEmptyLandRecord(1), demandAreaHectare: '1', demandAreaAre: '60' };
  const r2 = { ...createEmptyLandRecord(2), demandAreaHectare: '0', demandAreaAre: '55' };
  assert.equal(computeTotalDemandArea([r1, r2]), '2 हेक्टर 15 आर');
});

test('extractGatNumbers deduplicates and formats Gat numbers', () => {
  const r1 = { ...createEmptyLandRecord(1), surveyGatNumber: '104/2' };
  const r2 = { ...createEmptyLandRecord(2), surveyGatNumber: '105/1' };
  const r3 = { ...createEmptyLandRecord(3), surveyGatNumber: '104/2' };
  assert.equal(extractGatNumbers([r1, r2, r3]), '104/2, 105/1');
});

test('getDisplayRowsForDocument ignores completely empty rows, pads to 6 default rows, and expands past 6', () => {
  const mixedRows = [
    createEmptyLandRecord(1),
    { ...createEmptyLandRecord(2), cropName: 'ऊस' },
    createEmptyLandRecord(3),
    { ...createEmptyLandRecord(4), surveyGatNumber: '42/1', demandAreaHectare: '1' },
  ];
  const padded = getDisplayRowsForDocument(mixedRows, 6);
  assert.equal(padded.length, 6);
  assert.equal(padded[0].serialNo, 1);
  assert.equal(padded[0].cropName, 'ऊस');
  assert.equal(padded[1].serialNo, 2);
  assert.equal(padded[1].surveyGatNumber, '42/1');
  assert.equal(padded[2].cropName, '');
  assert.equal(padded[5].serialNo, 6);

  const eightFilledRows = Array.from({ length: 8 }, (_, i) => ({
    ...createEmptyLandRecord(i + 1),
    cropName: `पीक ${i + 1}`,
  }));
  const expanded = getDisplayRowsForDocument(eightFilledRows, 6);
  assert.equal(expanded.length, 8);
  assert.equal(expanded[7].serialNo, 8);
});

test('renumberLandRecords keeps sequential numbering after deletion', () => {
  const rows = [
    { ...createEmptyLandRecord(1), cropName: 'ऊस' },
    { ...createEmptyLandRecord(5), cropName: 'कापूस' },
  ];
  const renumbered = renumberLandRecords(rows);
  assert.deepEqual(
    renumbered.map((r) => r.serialNo),
    [1, 2]
  );
});

test('buildReceiptFromApplication maps fields automatically and keeps remarks initially blank', () => {
  const form = createInitialFormData(DEFAULT_INSTITUTION_SETTINGS);
  form.salutation = 'श्री.';
  form.applicantName = 'रमेश पाटील';
  form.distributionNumber = '11';
  form.applicationDate = '2026-12-04';
  form.season = 'रब्बी';
  form.landRecords = [
    {
      ...createEmptyLandRecord(1),
      surveyGatNumber: '42/1',
      cropName: 'गहू',
      demandAreaHectare: '1',
      demandAreaAre: '20',
    },
  ];

  const receipt = buildReceiptFromApplication(form, 'SVPVS-2026-1001', DEFAULT_INSTITUTION_SETTINGS);
  assert.equal(receipt.applicationNumber, 'SVPVS-2026-1001');
  assert.equal(receipt.applicantName, 'श्री. रमेश पाटील');
  assert.equal(receipt.distributionNumber, '11');
  assert.equal(receipt.applicationDate, '04/12/2026');
  assert.equal(receipt.season, 'रब्बी');
  assert.equal(receipt.demandArea, '1 हेक्टर 20 आर');
  assert.equal(receipt.gatNumbers, '42/1');
  assert.equal(receipt.remarks, '');
});

test('buildWhatsAppMessage produces exact Marathi copy without leaking Aadhaar or DOB', () => {
  const msg = buildWhatsAppMessage('SVPVS-2026-1001', 'श्री. रमेश पाटील');
  assert.match(msg, /नमस्कार,/);
  assert.match(msg, /अर्ज क्रमांक: SVPVS-2026-1001/);
  assert.match(msg, /अर्जदाराचे नाव: श्री\. रमेश पाटील/);
  assert.match(msg, /कृपया अर्ज तपासावा\./);
  assert.doesNotMatch(msg, /आधार/);
});

test('validateApplicationForm validates core applicant info while keeping all crop-table fields optional', () => {
  const form = createInitialFormData(DEFAULT_INSTITUTION_SETTINGS);
  const errs = validateApplicationForm(form);
  assert.ok(errs.applicantName);
  assert.ok(errs.villageAddress);
  assert.ok(errs.mobile);
  assert.ok(errs.dob);
  assert.ok(errs.aadhaar);
  assert.equal(errs.landRecords, undefined);
  assert.ok(errs.consentAccepted);

  // Completely blank crop-table rows must still allow submission when applicant details are valid
  form.applicantName = 'रमेश पाटील';
  form.villageAddress = 'विहामंडवा';
  form.mobile = '9876543210';
  form.dob = '1982-05-14';
  form.aadhaar = '234567891234';
  form.applicationDate = '2026-12-04';
  form.consentAccepted = true;
  assert.equal(Object.keys(validateApplicationForm(form)).length, 0);

  // Partially completed crop-table rows (e.g. only cropName or only gatNumber) must also pass cleanly
  form.landRecords = [
    createEmptyLandRecord(1),
    { ...createEmptyLandRecord(2), cropName: 'ऊस' },
    { ...createEmptyLandRecord(3), surveyGatNumber: '55/2', demandAreaHectare: '1' },
  ];
  assert.equal(Object.keys(validateApplicationForm(form)).length, 0);
});

test('generateApplicationNumber adheres to Firestore regex constraint', () => {
  const appNo = generateApplicationNumber('SVPVS', new Date('2026-12-04T00:00:00Z'), '12041234');
  assert.match(appNo, /^SVPVS-[0-9]{4}-[0-9A-Z]{4,12}$/);
});
