import { describe, expect, test } from 'bun:test';
import {
  BREAK_GLASS_ELEVATION_REQUESTED_EVENT,
  BREAK_GLASS_EXPIRED_EVENT,
  BREAK_GLASS_TOKEN_TYPE,
  normalizeBreakGlassScopeEntries,
  parseBreakGlassClaimResponse,
  parseBreakGlassElevationRequestedEvent,
  parseBreakGlassExpiredEvent,
  parseBreakGlassGrantDispatchResponse,
} from './break-glass-types';

const TENANT = '11111111-1111-4111-8111-111111111111';
const REQUEST = '22222222-2222-4222-8222-222222222222';
const REQUESTER = '33333333-3333-4333-8333-333333333333';
const APPROVER_1 = '44444444-4444-4444-8444-444444444444';
const APPROVER_2 = '55555555-5555-4555-8555-555555555555';

function validElevationEvent() {
  return {
    type: BREAK_GLASS_ELEVATION_REQUESTED_EVENT,
    request_id: REQUEST,
    tenant_id: TENANT,
    requester_id: REQUESTER,
    reason: 'Trauma resuscitation record access',
    emergency_category: 'patient_safety',
    resource_scope: [{ resource: 'patient:pat-42', actions: ['read'] }],
    requested_duration_seconds: 900,
    approver_ids: [APPROVER_1, APPROVER_2],
    approval_expires_at: '2026-12-25T10:15:00.000Z',
    elevation_starts_at: '2026-12-25T10:05:00.000Z',
    elevation_expires_at: '2026-12-25T10:20:00.000Z',
    correlation_id: 'corr-bg-1',
    lifecycle_state: 'elevation_requested',
  };
}

describe('break-glass shared contract', () => {
  test('parses valid elevation-requested event including optional approval_expires_at', () => {
    const parsed = parseBreakGlassElevationRequestedEvent(validElevationEvent());
    expect(parsed.request_id).toBe(REQUEST);
    expect(parsed.approval_expires_at).toBe('2026-12-25T10:15:00.000Z');
    expect(parsed.resource_scope).toEqual([{ resource: 'patient:pat-42', actions: ['read'] }]);
  });

  test('refuses string resource_scope, wildcard scopes, unscoped clinical resources, and unknown extra keys', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        resource_scope: 'patient:pat-42:read',
      }),
    ).toThrow(/resource_scope must be an array/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        resource_scope: [{ resource: '*', actions: ['read'] }],
      }),
    ).toThrow(/wildcard scopes are not allowed/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        resource_scope: [{ resource: 'patient:pat-42', actions: ['*'] }],
      }),
    ).toThrow(/wildcard scopes are not allowed/);

    for (const unscoped of [
      'Encounter',
      'healthstack-meds',
      'healthstack-problems',
      'clinical-docs',
      'Composition',
      'lab-results',
    ]) {
      expect(() =>
        parseBreakGlassElevationRequestedEvent({
          ...validElevationEvent(),
          resource_scope: [{ resource: unscoped, actions: ['read'] }],
        }),
      ).toThrow(/specific patient or record id/);
    }

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        resource_scope: [{ resource: 'Patient/all', actions: ['read'] }],
      }),
    ).toThrow(/concrete patient or record id/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        unexpected_field: true,
      }),
    ).toThrow(/unrecognized key/);
  });

  test('enforces window bounds and two-person independence in shared parser', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        requested_duration_seconds: 60,
        elevation_starts_at: '2026-12-25T10:05:00.000Z',
        elevation_expires_at: '2036-12-25T10:05:00.000Z',
      }),
    ).toThrow(/exceeds requested_duration_seconds/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        elevation_starts_at: '2026-12-25T10:20:00.000Z',
        elevation_expires_at: '2026-12-25T10:05:00.000Z',
      }),
    ).toThrow(/strictly after elevation_starts_at/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        approver_ids: [REQUESTER],
      }),
    ).toThrow(/at least 2 distinct approvers/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validElevationEvent(),
        approver_ids: [REQUESTER, APPROVER_1],
      }),
    ).toThrow(/requester_id cannot be an approver/);
  });

  test('parses expired event with expired_at and permits revoking legacy wildcard grants', () => {
    const parsed = parseBreakGlassExpiredEvent({
      ...validElevationEvent(),
      type: BREAK_GLASS_EXPIRED_EVENT,
      lifecycle_state: 'expired',
      resource_scope: [{ resource: '*', actions: ['*'] }],
      expired_at: '2026-12-25T10:20:00.000Z',
    });
    expect(parsed.type).toBe(BREAK_GLASS_EXPIRED_EVENT);
    expect(parsed.expired_at).toBe('2026-12-25T10:20:00.000Z');
  });

  test('parses token-less dispatch response and requester claim response separately', () => {
    expect(
      normalizeBreakGlassScopeEntries([{ resource: ' Encounter/enc-99 ', actions: [' read '] }]),
    ).toEqual([{ resource: 'Encounter/enc-99', actions: ['read'] }]);

    const dispatched = parseBreakGlassGrantDispatchResponse({
      request_id: REQUEST,
      tenant_id: TENANT,
      requester_id: REQUESTER,
      status: 'granted',
      expires_in: 900,
      reissued: false,
    });
    expect(dispatched.status).toBe('granted');

    // Dispatch response MUST refuse carrying a raw token
    expect(() =>
      parseBreakGlassGrantDispatchResponse({
        request_id: REQUEST,
        tenant_id: TENANT,
        requester_id: REQUESTER,
        status: 'granted',
        expires_in: 900,
        reissued: false,
        token: 'leak',
      }),
    ).toThrow(/unrecognized key/);

    const claimed = parseBreakGlassClaimResponse({
      token: 'bg-token-12345678',
      token_type: BREAK_GLASS_TOKEN_TYPE,
      expires_in: 900,
      request_id: REQUEST,
      tenant_id: TENANT,
      reissued: false,
    });
    expect(claimed.token_type).toBe(BREAK_GLASS_TOKEN_TYPE);
  });
});
