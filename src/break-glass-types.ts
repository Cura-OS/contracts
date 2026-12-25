/**
 * Shared wire contract for break-glass emergency privilege elevation between
 * workflow-core-service (producer) and identity-service (consumer/issuer).
 *
 * Single source of truth for event names, HTTP paths, command-token header,
 * strict non-wildcard scope entries, and exact event/response shapes so both
 * services always agree on every field and timestamp.
 */

export const BREAK_GLASS_REQUESTED_EVENT = 'curaos.security.break-glass.requested.v1';
export const BREAK_GLASS_APPROVAL_RECORDED_EVENT =
  'curaos.security.break-glass.approval-recorded.v1';
export const BREAK_GLASS_REJECTED_EVENT = 'curaos.security.break-glass.rejected.v1';
export const BREAK_GLASS_ELEVATION_REQUESTED_EVENT =
  'curaos.security.break-glass.elevation-requested.v1';
export const BREAK_GLASS_ELEVATION_FAILED_EVENT =
  'curaos.security.break-glass.elevation-failed.v1';
export const BREAK_GLASS_GRANTED_EVENT = 'curaos.security.break-glass.granted.v1';
export const BREAK_GLASS_EXPIRED_EVENT = 'curaos.security.break-glass.expired.v1';
export const BREAK_GLASS_USED_EVENT = 'curaos.security.break-glass.used.v1';
export const BREAK_GLASS_FAILED_EVENT = 'curaos.security.break-glass.failed.v1';
export const BREAK_GLASS_REVIEW_QUEUED_EVENT = 'curaos.security.break-glass.review-queued.v1';
export const BREAK_GLASS_REVIEW_COMPLETED_EVENT = 'curaos.security.break-glass.review-completed.v1';

export const BREAK_GLASS_TOKEN_TYPE = 'CuraOS-BreakGlass';
export const BREAK_GLASS_WORKFLOW_COMMAND_TOKEN_HEADER = 'x-curaos-workflow-command-token';
export const BREAK_GLASS_ELEVATION_PATH = '/break-glass/workflow/elevations';
export const BREAK_GLASS_EXPIRED_PATH = '/break-glass/workflow/expired';
export const BREAK_GLASS_USE_PATH = '/break-glass/use';

export const BREAK_GLASS_MAX_SCOPE_ENTRIES = 32;
export const BREAK_GLASS_MAX_ACTIONS_PER_SCOPE = 16;
export const BREAK_GLASS_MAX_DURATION_SECONDS = 86_400;
export const BREAK_GLASS_MAX_APPROVERS = 16;

export interface BreakGlassScopeEntry {
  readonly resource: string;
  readonly actions: readonly string[];
}

export interface BreakGlassElevationRequestedEvent {
  readonly type: typeof BREAK_GLASS_ELEVATION_REQUESTED_EVENT;
  readonly request_id: string;
  readonly tenant_id: string;
  readonly requester_id: string;
  readonly reason: string;
  readonly emergency_category: string;
  readonly resource_scope: readonly BreakGlassScopeEntry[];
  readonly requested_duration_seconds: number;
  readonly approver_ids: readonly string[];
  readonly approval_expires_at?: string;
  readonly elevation_starts_at: string;
  readonly elevation_expires_at: string;
  readonly correlation_id: string;
  readonly lifecycle_state: 'elevation_requested';
}

export interface BreakGlassExpiredEvent {
  readonly type: typeof BREAK_GLASS_EXPIRED_EVENT;
  readonly request_id: string;
  readonly tenant_id: string;
  readonly requester_id: string;
  readonly reason: string;
  readonly emergency_category: string;
  readonly resource_scope: readonly BreakGlassScopeEntry[];
  readonly requested_duration_seconds: number;
  readonly approver_ids: readonly string[];
  readonly approval_expires_at?: string;
  readonly elevation_starts_at: string;
  readonly elevation_expires_at: string;
  readonly expired_at?: string;
  readonly correlation_id: string;
  readonly lifecycle_state: 'expired';
}

export interface BreakGlassGrantResponse {
  readonly token: string;
  readonly token_type: typeof BREAK_GLASS_TOKEN_TYPE;
  readonly expires_in: number;
  readonly request_id: string;
  readonly tenant_id: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATETIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

const ELEVATION_REQUESTED_KEYS = new Set([
  'type',
  'request_id',
  'tenant_id',
  'requester_id',
  'reason',
  'emergency_category',
  'resource_scope',
  'requested_duration_seconds',
  'approver_ids',
  'approval_expires_at',
  'elevation_starts_at',
  'elevation_expires_at',
  'correlation_id',
  'lifecycle_state',
]);

const EXPIRED_KEYS = new Set([...ELEVATION_REQUESTED_KEYS, 'expired_at']);

const GRANT_RESPONSE_KEYS = new Set([
  'token',
  'token_type',
  'expires_in',
  'request_id',
  'tenant_id',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertAllowedKeys(
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  label: string,
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(`${label}: unrecognized key "${key}"`);
    }
  }
}

function parseUuid(value: unknown, field: string): string {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new Error(`${field} must be a UUID`);
  }
  return value;
}

function parseSafeText(value: unknown, field: string, maxLen = 256): string {
  if (typeof value !== 'string') {
    throw new Error(`${field} must be a non-empty string`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLen) {
    throw new Error(`${field} must be between 1 and ${maxLen} characters`);
  }
  return trimmed;
}

function parseIsoDatetime(value: unknown, field: string): string {
  if (typeof value !== 'string' || !ISO_DATETIME_RE.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${field} must be an ISO-8601 datetime`);
  }
  return value;
}

/**
 * Validate and normalize break-glass scope entries.
 * Wildcards (`*`) are refused unless `allowLegacyWildcard` is explicitly true
 * (used only when revoking/expiring pre-existing legacy grants).
 */
export function normalizeBreakGlassScopeEntries(
  raw: unknown,
  options: { readonly allowLegacyWildcard?: boolean } = {},
): readonly BreakGlassScopeEntry[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > BREAK_GLASS_MAX_SCOPE_ENTRIES) {
    throw new Error(
      `resource_scope must be an array of 1..${BREAK_GLASS_MAX_SCOPE_ENTRIES} scope entries`,
    );
  }
  const allowWildcard = options.allowLegacyWildcard === true;
  const out: BreakGlassScopeEntry[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      throw new Error('resource_scope entry must be an object');
    }
    assertAllowedKeys(entry, new Set(['resource', 'actions']), 'resource_scope entry');
    const resource = parseSafeText(entry.resource, 'resource_scope.resource', 96);
    if (!allowWildcard && resource.includes('*')) {
      throw new Error('wildcard scopes are not allowed');
    }
    if (
      !Array.isArray(entry.actions) ||
      entry.actions.length === 0 ||
      entry.actions.length > BREAK_GLASS_MAX_ACTIONS_PER_SCOPE
    ) {
      throw new Error(
        `resource_scope.actions must be an array of 1..${BREAK_GLASS_MAX_ACTIONS_PER_SCOPE} actions`,
      );
    }
    const actions: string[] = [];
    for (const action of entry.actions) {
      const normalized = parseSafeText(action, 'resource_scope.actions[]', 64);
      if (!allowWildcard && normalized.includes('*')) {
        throw new Error('wildcard scopes are not allowed');
      }
      actions.push(normalized);
    }
    out.push({ resource, actions });
  }
  return out;
}

function parseBaseFields(
  raw: unknown,
  allowedKeys: ReadonlySet<string>,
  label: string,
  allowLegacyWildcard: boolean,
) {
  if (!isRecord(raw)) {
    throw new Error(`${label} must be an object`);
  }
  assertAllowedKeys(raw, allowedKeys, label);

  const duration = raw.requested_duration_seconds;
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration <= 0 ||
    duration > BREAK_GLASS_MAX_DURATION_SECONDS
  ) {
    throw new Error(
      `requested_duration_seconds must be an integer between 1 and ${BREAK_GLASS_MAX_DURATION_SECONDS}`,
    );
  }

  if (
    !Array.isArray(raw.approver_ids) ||
    raw.approver_ids.length === 0 ||
    raw.approver_ids.length > BREAK_GLASS_MAX_APPROVERS
  ) {
    throw new Error(`approver_ids must be an array of 1..${BREAK_GLASS_MAX_APPROVERS} UUIDs`);
  }
  const approverIds = raw.approver_ids.map((id) => parseUuid(id, 'approver_ids[]'));

  const approvalExpiresAt =
    raw.approval_expires_at === undefined
      ? undefined
      : parseIsoDatetime(raw.approval_expires_at, 'approval_expires_at');

  return {
    request_id: parseUuid(raw.request_id, 'request_id'),
    tenant_id: parseUuid(raw.tenant_id, 'tenant_id'),
    requester_id: parseUuid(raw.requester_id, 'requester_id'),
    reason: parseSafeText(raw.reason, 'reason'),
    emergency_category: parseSafeText(raw.emergency_category, 'emergency_category'),
    resource_scope: normalizeBreakGlassScopeEntries(raw.resource_scope, { allowLegacyWildcard }),
    requested_duration_seconds: duration,
    approver_ids: approverIds,
    ...(approvalExpiresAt !== undefined ? { approval_expires_at: approvalExpiresAt } : {}),
    elevation_starts_at: parseIsoDatetime(raw.elevation_starts_at, 'elevation_starts_at'),
    elevation_expires_at: parseIsoDatetime(raw.elevation_expires_at, 'elevation_expires_at'),
    correlation_id: parseSafeText(raw.correlation_id, 'correlation_id'),
  };
}

export function parseBreakGlassElevationRequestedEvent(
  raw: unknown,
): BreakGlassElevationRequestedEvent {
  const base = parseBaseFields(
    raw,
    ELEVATION_REQUESTED_KEYS,
    'BreakGlassElevationRequestedEvent',
    false,
  );
  const obj = raw as Record<string, unknown>;
  if (obj.type !== BREAK_GLASS_ELEVATION_REQUESTED_EVENT) {
    throw new Error(`type must be ${BREAK_GLASS_ELEVATION_REQUESTED_EVENT}`);
  }
  if (obj.lifecycle_state !== 'elevation_requested') {
    throw new Error('lifecycle_state must be elevation_requested');
  }
  return {
    type: BREAK_GLASS_ELEVATION_REQUESTED_EVENT,
    lifecycle_state: 'elevation_requested',
    ...base,
  };
}

export function parseBreakGlassExpiredEvent(raw: unknown): BreakGlassExpiredEvent {
  const base = parseBaseFields(raw, EXPIRED_KEYS, 'BreakGlassExpiredEvent', true);
  const obj = raw as Record<string, unknown>;
  if (obj.type !== BREAK_GLASS_EXPIRED_EVENT) {
    throw new Error(`type must be ${BREAK_GLASS_EXPIRED_EVENT}`);
  }
  if (obj.lifecycle_state !== 'expired') {
    throw new Error('lifecycle_state must be expired');
  }
  const expiredAt =
    obj.expired_at === undefined ? undefined : parseIsoDatetime(obj.expired_at, 'expired_at');
  return {
    type: BREAK_GLASS_EXPIRED_EVENT,
    lifecycle_state: 'expired',
    ...base,
    ...(expiredAt !== undefined ? { expired_at: expiredAt } : {}),
  };
}

export function parseBreakGlassGrantResponse(raw: unknown): BreakGlassGrantResponse {
  if (!isRecord(raw)) {
    throw new Error('BreakGlassGrantResponse must be an object');
  }
  assertAllowedKeys(raw, GRANT_RESPONSE_KEYS, 'BreakGlassGrantResponse');
  const token = parseSafeText(raw.token, 'token', 256);
  if (token.length < 8) {
    throw new Error('token must be at least 8 characters');
  }
  if (raw.token_type !== BREAK_GLASS_TOKEN_TYPE) {
    throw new Error(`token_type must be ${BREAK_GLASS_TOKEN_TYPE}`);
  }
  if (typeof raw.expires_in !== 'number' || !Number.isInteger(raw.expires_in) || raw.expires_in < 0) {
    throw new Error('expires_in must be a non-negative integer');
  }
  return {
    token,
    token_type: BREAK_GLASS_TOKEN_TYPE,
    expires_in: raw.expires_in,
    request_id: parseUuid(raw.request_id, 'request_id'),
    tenant_id: parseUuid(raw.tenant_id, 'tenant_id'),
  };
}
