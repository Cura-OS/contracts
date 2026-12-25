import { describe, expect, test } from 'bun:test';
import {
  BREAK_GLASS_ELEVATION_REQUESTED_EVENT,
  BREAK_GLASS_EXPIRED_EVENT,
  BREAK_GLASS_TOKEN_TYPE,
  assertBreakGlassOpaqueRef,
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
const CORRELATION = '66666666-6666-4666-8666-666666666666';

function validLeaderQuorumEvent() {
  return {
    type: BREAK_GLASS_ELEVATION_REQUESTED_EVENT,
    request_id: REQUEST,
    tenant_id: TENANT,
    requester_id: REQUESTER,
    reason: 'trauma_resuscitation',
    reason_ref: 'overlay:bg-reason-42',
    emergency_category: 'patient_safety',
    resource_scope: [{ resource: 'patient:pat-42', actions: ['read'] }],
    requested_duration_seconds: 900,
    requested_at: '2026-12-25T10:00:00.000Z',
    leader_wait_seconds: 300,
    approval_basis: 'leader_quorum' as const,
    approvals: [
      {
        approver_id: APPROVER_1,
        role: 'clinician' as const,
        is_leader: false,
        approved_at: '2026-12-25T10:01:00.000Z',
      },
      {
        approver_id: APPROVER_2,
        role: 'break-glass-admin' as const,
        is_leader: true,
        approved_at: '2026-12-25T10:02:00.000Z',
      },
    ],
    approver_ids: [APPROVER_1, APPROVER_2],
    approval_expires_at: '2026-12-25T10:15:00.000Z',
    elevation_starts_at: '2026-12-25T10:02:00.000Z',
    elevation_expires_at: '2026-12-25T10:17:00.000Z',
    correlation_id: CORRELATION,
    lifecycle_state: 'elevation_requested',
  };
}

function validLeaderTimeoutEvent() {
  return {
    ...validLeaderQuorumEvent(),
    approval_basis: 'leader_timeout_clinician_quorum' as const,
    approvals: [
      {
        approver_id: APPROVER_1,
        role: 'clinician' as const,
        is_leader: false,
        approved_at: '2026-12-25T10:01:00.000Z',
      },
      {
        approver_id: APPROVER_2,
        role: 'clinician' as const,
        is_leader: false,
        approved_at: '2026-12-25T10:02:00.000Z',
      },
    ],
    elevation_starts_at: '2026-12-25T10:05:00.000Z',
    elevation_expires_at: '2026-12-25T10:20:00.000Z',
  };
}

describe('break-glass shared contract (ADR-0328 point 12)', () => {
  test('parses valid leader_quorum and leader_timeout_clinician_quorum events with fixed codes and opaque refs', () => {
    const parsed = parseBreakGlassElevationRequestedEvent(validLeaderQuorumEvent());
    expect(parsed.request_id).toBe(REQUEST);
    expect(parsed.reason).toBe('trauma_resuscitation');
    expect(parsed.reason_ref).toBe('overlay:bg-reason-42');
    expect(parsed.approval_basis).toBe('leader_quorum');
    expect(parsed.approvals).toHaveLength(2);

    const timeoutParsed = parseBreakGlassElevationRequestedEvent(validLeaderTimeoutEvent(), {
      now: new Date('2026-12-25T10:05:01.000Z'),
    });
    expect(timeoutParsed.approval_basis).toBe('leader_timeout_clinician_quorum');
  });

  test('refuses free-text reason, reason_ref, emergency_category, correlation_id, or actions', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        reason: 'Patient Jane Doe collapsed in ER',
      }),
    ).toThrow(/fixed break-glass reason code/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        reason_ref: 'free text with spaces',
      }),
    ).toThrow(/opaque reference/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        emergency_category: 'Jane Doe, room 12, overdose',
      }),
    ).toThrow(/emergency_category must be a fixed code/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        correlation_id: 'Jane Doe room 12',
      }),
    ).toThrow(/correlation_id must be a UUID/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        resource_scope: [{ resource: 'patient:pat-42', actions: ['Jane Doe room 12'] }],
      }),
    ).toThrow(/fixed action code/);

    expect(assertBreakGlassOpaqueRef('overlay:bg-123', 'reason_ref')).toBe('overlay:bg-123');
  });

  test('refuses leader_timeout_clinician_quorum with leader_wait_seconds shorter than policy minimum', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent(
        {
          ...validLeaderTimeoutEvent(),
          leader_wait_seconds: 1,
          elevation_starts_at: '2026-12-25T10:00:02.000Z',
          elevation_expires_at: '2026-12-25T10:15:02.000Z',
        },
        { minLeaderWaitSeconds: 300, now: new Date('2026-12-25T10:00:02.000Z') },
      ),
    ).toThrow(/shorter than policy minimum/);
  });

  test('enforces ADR-0328 point 12 leader-or-timeout proof independently', () => {
    // Two clinicians claiming leader_quorum -> rejected
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderTimeoutEvent(),
        approval_basis: 'leader_quorum',
      }),
    ).toThrow(/leader role/);

    // Spoofed is_leader=true on plain clinician role -> rejected
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        approvals: [
          {
            approver_id: APPROVER_1,
            role: 'clinician',
            is_leader: true,
            approved_at: '2026-12-25T10:01:00.000Z',
          },
          {
            approver_id: APPROVER_2,
            role: 'clinician',
            is_leader: false,
            approved_at: '2026-12-25T10:02:00.000Z',
          },
        ],
      }),
    ).toThrow(/conflicts with approvals/);

    // leader_timeout_clinician_quorum BEFORE 5 minutes elapsed -> rejected
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderTimeoutEvent(),
        elevation_starts_at: '2026-12-25T10:04:59.000Z',
        elevation_expires_at: '2026-12-25T10:19:59.000Z',
      }),
    ).toThrow(/leader_wait_seconds/);

    // leader_timeout_clinician_quorum rejected when server clock has not reached timeout
    expect(() =>
      parseBreakGlassElevationRequestedEvent(validLeaderTimeoutEvent(), {
        now: new Date('2026-12-25T10:04:00.000Z'),
      }),
    ).toThrow(/server clock/);
  });

  test('refuses string resource_scope, wildcard scopes, unscoped clinical resources, and unknown extra keys', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        resource_scope: 'patient:pat-42:read',
      }),
    ).toThrow(/resource_scope must be an array/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        resource_scope: [{ resource: '*', actions: ['read'] }],
      }),
    ).toThrow(/wildcard scopes are not allowed/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        resource_scope: [{ resource: 'patient:pat-42', actions: ['*'] }],
      }),
    ).toThrow(/wildcard scopes are not allowed/);

    for (const unscoped of ['Encounter', 'healthstack-meds', 'clinical-docs', 'lab-results']) {
      expect(() =>
        parseBreakGlassElevationRequestedEvent({
          ...validLeaderQuorumEvent(),
          resource_scope: [{ resource: unscoped, actions: ['read'] }],
        }),
      ).toThrow(/specific patient or record id/);
    }

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        unexpected_field: true,
      }),
    ).toThrow(/unrecognized key/);
  });

  test('enforces window bounds and two-person independence', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        requested_duration_seconds: 60,
        elevation_starts_at: '2026-12-25T10:05:00.000Z',
        elevation_expires_at: '2036-12-25T10:05:00.000Z',
      }),
    ).toThrow(/exceeds requested_duration_seconds/);

    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        approver_ids: [REQUESTER, APPROVER_1],
        approvals: [
          {
            approver_id: REQUESTER,
            role: 'break-glass-admin',
            is_leader: true,
            approved_at: '2026-12-25T10:01:00.000Z',
          },
          {
            approver_id: APPROVER_1,
            role: 'clinician',
            is_leader: false,
            approved_at: '2026-12-25T10:02:00.000Z',
          },
        ],
      }),
    ).toThrow(/requester_id cannot be an approver/);
  });

  test('parses expired event with leader revocation fields and permits revoking legacy wildcard grants', () => {
    const parsed = parseBreakGlassExpiredEvent({
      ...validLeaderQuorumEvent(),
      type: BREAK_GLASS_EXPIRED_EVENT,
      lifecycle_state: 'expired',
      resource_scope: [{ resource: '*', actions: ['*'] }],
      expired_at: '2026-12-25T10:06:00.000Z',
      revoked_by_leader_id: APPROVER_2,
      revocation_reason_code: 'leader_revocation',
    });
    expect(parsed.type).toBe(BREAK_GLASS_EXPIRED_EVENT);
    expect(parsed.revoked_by_leader_id).toBe(APPROVER_2);
    expect(parsed.revocation_reason_code).toBe('leader_revocation');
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

  test('refuses export action in break-glass resource scopes', () => {
    expect(() =>
      parseBreakGlassElevationRequestedEvent({
        ...validLeaderQuorumEvent(),
        resource_scope: [{ resource: 'patient:pat-1', actions: ['export'] }],
      }),
    ).toThrow(/must be a fixed action code/);
  });
});
