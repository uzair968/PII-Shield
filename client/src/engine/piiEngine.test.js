import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeAndRedact,
  isValidLuhn,
  isValidIPv4,
  DEFAULT_ENABLED_DETECTORS,
} from './piiEngine.js';
import { OFFICIAL_SAMPLE_RECORD } from './sampleData.js';

test('Luhn validator accepts valid cards and blocks non-Luhn 16-digit IDs', () => {
  assert.equal(isValidLuhn('4532-0192-8374-1238'), true);
  assert.equal(isValidLuhn('5425233430109903'), true);
  assert.equal(isValidLuhn('3782 822463 10005'), true);
  assert.equal(isValidLuhn('6011000990139424'), true);

  // Intentional non-Luhn order/batch IDs
  assert.equal(isValidLuhn('9876-5432-1098-1120'), false);
  assert.equal(isValidLuhn('4111-2222-3333-4445'), false);
  assert.equal(isValidLuhn('1234567890123450'), false);
  assert.equal(isValidLuhn('0000000000000000'), false);
});

test('IPv4 validator strictly enforces 0-255 octets', () => {
  assert.equal(isValidIPv4('192.168.14.1'), true);
  assert.equal(isValidIPv4('0.0.0.0'), true);
  assert.equal(isValidIPv4('255.255.255.255'), true);
  assert.equal(isValidIPv4('256.300.12.9'), false);
  assert.equal(isValidIPv4('01.2.3.4'), false);
});

test('Sample record detects all 6 categories and blocks 3 non-Luhn false positives', () => {
  const res = analyzeAndRedact(OFFICIAL_SAMPLE_RECORD, {
    enabledDetectors: DEFAULT_ENABLED_DETECTORS,
    redactionMode: 'full',
    typedLabels: true,
  });

  assert.equal(res.luhnBlockedCount, 3);
  assert.equal(res.entityCounts.email, 7);
  assert.equal(res.entityCounts.pan, 5);
  assert.equal(res.entityCounts.aadhaar, 5);
  assert.equal(res.entityCounts.creditCard, 6);
  assert.equal(res.entityCounts.phone, 5);
  assert.equal(res.entityCounts.ipv4, 8);

  // Ensure non-Luhn batch/order IDs and invalid IP remain intact in sanitized output
  assert.ok(res.sanitizedText.includes('9876-5432-1098-1120'));
  assert.ok(res.sanitizedText.includes('4111-2222-3333-4445'));
  assert.ok(res.sanitizedText.includes('1234567890123450'));
  assert.ok(res.sanitizedText.includes('256.300.12.9'));

  // Ensure zero raw PII remains
  assert.ok(!res.sanitizedText.includes('aarav.deshmukh@nic-portal.gov.in'));
  assert.ok(!res.sanitizedText.includes('ABCDE1234F'));
  assert.ok(!res.sanitizedText.includes('2345 6789 0123'));
  assert.ok(!res.sanitizedText.includes('4532-0192-8374-1238'));
});

test('Consistent pseudonymization maps recurring entities to identical tokens', () => {
  const res = analyzeAndRedact(OFFICIAL_SAMPLE_RECORD, {
    enabledDetectors: DEFAULT_ENABLED_DETECTORS,
    redactionMode: 'pseudonym',
    typedLabels: false,
  });

  const emailEntry = res.pseudonymRegister.find((r) => r.token === 'EMAIL_01');
  assert.ok(emailEntry);
  assert.equal(emailEntry.count, 3);

  const cardEntry = res.pseudonymRegister.find((r) => r.token === 'CARD_01');
  assert.ok(cardEntry);
  assert.equal(cardEntry.count, 2);
});

test('Partial masking preserves minimal verification context', () => {
  const sample = 'Email: user@domain.com | Card: 4532-0192-8374-1238 | Aadhaar: 2345 6789 0123 | PAN: ABCDE1234F';
  const res = analyzeAndRedact(sample, {
    enabledDetectors: DEFAULT_ENABLED_DETECTORS,
    redactionMode: 'partial',
  });
  assert.ok(res.sanitizedText.includes('u***@domain.com'));
  assert.ok(res.sanitizedText.includes('XXXX-XXXX-XXXX-1238'));
  assert.ok(res.sanitizedText.includes('XXXX-XXXX-0123'));
  assert.ok(res.sanitizedText.includes('AB***1234*'));
});
