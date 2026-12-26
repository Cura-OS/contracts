import { expect, test } from 'bun:test';
import { parseCredentialGateDecision } from './credential-gate';

const request = { subjectRef: 'worker', requiredTypeIds: ['a', 'b', 'a'] };
const good = { contractVersion: 'v1', subjectRef: 'worker', requiredTypeIds: ['a', 'b'],
  allowed: true, blocking: [], warnings: [] };
const missing = { credentialTypeId: 'a', reason: 'missing', credentialId: null, expiresAt: null, daysRemaining: null };
const warning = { credentialTypeId: 'b', tier: 'expiring-14', credentialId: 'record', expiresAt: '2030-01-01', daysRemaining: 10 };

test('v1 requires the same worker and complete set of distinct requirements', () => {
  for (const delta of [{ contractVersion: 'v2' }, { subjectRef: 'other' }, { requiredTypeIds: ['a'] },
    { requiredTypeIds: ['a', 'a'] }, { requiredTypeIds: ['b', 'c'] }, { warnings: null },
    { blocking: null }, { allowed: false }, { blocking: [missing] }, { warnings: [null] },
    { warnings: [{ ...warning, credentialTypeId: 'other' }] }, { warnings: [warning, warning] },
    { blocking: [missing], allowed: false, warnings: [{ ...warning, credentialTypeId: 'a' }] }]) {
    expect(() => parseCredentialGateDecision({ ...good, ...delta }, request)).toThrow('malformed');
  }
});

test('preserves warning-only approvals and projects only known denial fields', () => {
  expect(parseCredentialGateDecision({ ...good, warnings: [warning] }, request))
    .toEqual({ allowed: true, warnings: [warning], blocking: [] });
  const blocked = { ...good, allowed: false, blocking: [{ ...missing, extra: true }], warnings: [warning] };
  expect(parseCredentialGateDecision(blocked, request)).toEqual({ allowed: false, blocking: [missing], warnings: [warning] });
  expect(parseCredentialGateDecision({ ...blocked, blocking: [{ ...missing, reason: 'expired', credentialId: 'record' }] }, request).allowed).toBe(false);
});
