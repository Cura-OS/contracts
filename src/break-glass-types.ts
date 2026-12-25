/**
 * Shared wire contract for break-glass emergency privilege elevation between
 * workflow-core-service (producer) and identity-service (consumer/issuer).
 *
 * Single source of truth for event names, HTTP paths, command-token header,
 * strict non-wildcard entity-scoped clinical entries, approval/window bounds,
 * and exact dispatch vs requester-claim response shapes.
 */

export const BREAK_GLASS_REQUESTED_EVENT = 'curaos.security.break-glass.requested.v1';
export const BREAK_GLASS_APPROVAL_RECORDED_EVENT =
  'curaos.security.break-glass.approval-recorded.v1';
export const BREAK_GLASS_REJECTED_EVENT = 'curaos.security.break-glass.rejected.v1';
export const BREAK_GLASS_ELEVATION_REQUESTED_EVENT =
  'curaos.security.break-glass.elevation-requested.v1';
export const BREAK_GLASS_ELEVATION_GRANTED_EVENT =
  'curaos.security.break-glass.elevation-granted.v1';
export const BREAK_GLASS_ELEVATION_FAILED_EVENT =
  'curaos.security.break-glass.elevation-failed.v1';
export const BREAK_GLASS_GRANTED_EVENT = 'curaos.security.break-glass.granted.v1';
export const BREAK_GLASS_REISSUED_EVENT = 'curaos.security.break-glass.reissued.v1';
export const BREAK_GLASS_EXPIRED_EVENT = 'curaos.security.break-glass.expired.v1';
export const BREAK_GLASS_EXPIRATION_SYNC_FAILED_EVENT =
  'curaos.security.break-glass.expiration-sync-failed.v1';
export const BREAK_GLASS_EXPIRATION_SYNCED_EVENT =
  'curaos.security.break-glass.expiration-synced.v1';
export const BREAK_GLASS_USED_EVENT = 'curaos.security.break-glass.used.v1';
export const BREAK_GLASS_FAILED_EVENT = 'curaos.security.break-glass.failed.v1';
export const BREAK_GLASS_REVIEW_QUEUED_EVENT = 'curaos.security.break-glass.review-queued.v1';
export const BREAK_GLASS_REVIEW_COMPLETED_EVENT = 'curaos.security.break-glass.review-completed.v1';

export const BREAK_GLASS_TOKEN_TYPE = 'CuraOS-BreakGlass';
export const BREAK_GLASS_WORKFLOW_COMMAND_TOKEN_HEADER = 'x-curaos-workflow-command-token';
export const BREAK_GLASS_ELEVATION_PATH = '/break-glass/workflow/elevations';
export const BREAK_GLASS_EXPIRED_PATH = '/break-glass/workflow/expired';
export const BREAK_GLASS_CLAIM_PATH_PREFIX = '/break-glass/grants';
export const BREAK_GLASS_USE_PATH = '/break-glass/use';
export const BREAK_GLASS_TOKEN_EXCHANGE_PATH = '/break-glass/token-exchange';

export const BREAK_GLASS_MAX_SCOPE_ENTRIES = 32;
export const BREAK_GLASS_MAX_ACTIONS_PER_SCOPE = 16;
export const BREAK_GLASS_MAX_DURATION_SECONDS = 86_400;
export const BREAK_GLASS_MAX_APPROVERS = 16;
export const BREAK_GLASS_MIN_APPROVERS = 2;
export const BREAK_GLASS_WINDOW_TOLERANCE_MS = 5_000;

/**
 * Clinical / patient-owned resource types that MUST always be bound to a
 * specific patient or record identifier (`<type>/<id>` or `<type>:<id>`).
 * A bare type such as `Encounter` or `Patient` is refused so emergency access
 * can never widen silently to all patients in the clinic.
 */
export const BREAK_GLASS_PATIENT_SCOPED_RESOURCES: ReadonlySet<string> = new Set([
  'patient',
  'encounter',
  'observation',
  'diagnosticreport',
  'documentreference',
  'servicerequest',
  'medicationrequest',
  'medicationadministration',
  'medicationdispense',
  'condition',
  'allergyintolerance',
  'consent',
  'careplan',
  'procedure',
  'immunization',
  'imagingstudy',
  'claim',
  'explanationofbenefit',
  'healthstack.patient-chart',
  'healthstack-lab',
  'healthstack-imaging',
  'clinical-doc',
  'orders',
]);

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

/**
 * Response returned by identity-service to workflow-core-service when an
 * approved elevation is registered. Intentionally carries NO raw break-glass
 * token so neither workflow-core nor approvers ever see the requester's token.
 */
export interface BreakGlassGrantDispatchResponse {
  readonly request_id: string;
  readonly tenant_id: string;
  readonly requester_id: string;
  readonly status: 'granted';
  readonly expires_in: number;
  readonly reissued: boolean;
}

/**
 * Response returned directly to the authenticated requester by
 * POST /break-glass/grants/:requestId/claim.
 */
export interface BreakGlassClaimResponse {
  readonly token: string;
  readonly token_type: typeof BREAK_GLASS_TOKEN_TYPE;
  readonly expires_in: number;
  readonly request_id: string;
  readonly tenant_id: string;
  readonly reissued: boolean;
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

const GRANT_DISPATCH_RESPONSE_KEYS = new Set([
  'request_id',
  'tenant_id',
  'requester_id',
  'status',
  'expires_in',
  'reissued',
]);

const CLAIM_RESPONSE_KEYS = new Set([
  'token',
  'token_type',
  'expires_in',
  'request_id',
  'tenant_id',
  'reissued',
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
 * Rejects bare clinical resource types (e.g. `Encounter`, `Patient`,
 * `healthstack.patient-chart`) that omit an explicit patient or record id.
 */
export function assertBreakGlassResourceScoped(resource: string): void {
  const sepIndex = (() => {
    const slash = resource.indexOf('/');
    const colon = resource.indexOf(':');
    if (slash === -1) return colon;
    if (colon === -1) return slash;
    return Math.min(slash, colon);
  })();
  const base = (sepIndex === -1 ? resource : resource.slice(0, sepIndex)).toLowerCase();
  if (!BREAK_GLASS_PATIENT_SCOPED_RESOURCES.has(base)) {
    return;
  }
  if (sepIndex === -1) {
    throw new Error(
      `clinical resource "${resource}" must include a specific patient or record id (e.g. ${resource}/<id>)`,
    );
  }
  const qualifier = resource.slice(sepIndex + 1).trim();
  if (
    qualifier.length === 0 ||
    /\s/.test(qualifier) ||
    qualifier.includes('*') ||
    qualifier.toLowerCase() === 'all'
  ) {
    throw new Error(
      `clinical resource "${resource}" must specify a concrete patient or record id`,
    );
  }
}

/**
 * Validate and normalize break-glass scope entries.
 * Wildcards (`*`) and unscoped clinical resources are refused unless
 * `allowLegacyWildcard` is explicitly true (revoking pre-existing legacy grants).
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
  const allowLegacy = options.allowLegacyWildcard === true;
  const out: BreakGlassScopeEntry[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      throw new Error('resource_scope entry must be an object');
    }
    assertAllowedKeys(entry, new Set(['resource', 'actions']), 'resource_scope entry');
    const resource = parseSafeText(entry.resource, 'resource_scope.resource', 96);
    if (!allowLegacy) {
      if (resource.includes('*')) {
        throw new Error('wildcard scopes are not allowed');
      }
      assertBreakGlassResourceScoped(resource);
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
      if (!allowLegacy && normalized.includes('*')) {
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

  const requesterId = parseUuid(raw.requester_id, 'requester_id');
  const elevationStartsAt = parseIsoDatetime(raw.elevation_starts_at, 'elevation_starts_at');
  const elevationExpiresAt = parseIsoDatetime(raw.elevation_expires_at, 'elevation_expires_at');

  const startsMs = Date.parse(elevationStartsAt);
  const expiresMs = Date.parse(elevationExpiresAt);
  if (expiresMs <= startsMs) {
    throw new Error('elevation_expires_at must be strictly after elevation_starts_at');
  }

  return {
    request_id: parseUuid(raw.request_id, 'request_id'),
    tenant_id: parseUuid(raw.tenant_id, 'tenant_id'),
    requester_id: requesterId,
    reason: parseSafeText(raw.reason, 'reason'),
    emergency_category: parseSafeText(raw.emergency_category, 'emergency_category'),
    resource_scope: normalizeBreakGlassScopeEntries(raw.resource_scope, { allowLegacyWildcard }),
    requested_duration_seconds: duration,
    approver_ids: approverIds,
    ...(approvalExpiresAt !== undefined ? { approval_expires_at: approvalExpiresAt } : {}),
    elevation_starts_at: elevationStartsAt,
    elevation_expires_at: elevationExpiresAt,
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

  const distinctApprovers = new Set(base.approver_ids);
  if (distinctApprovers.size < BREAK_GLASS_MIN_APPROVERS) {
    throw new Error(
      `approver_ids must contain at least ${BREAK_GLASS_MIN_APPROVERS} distinct approvers`,
    );
  }
  if (distinctApprovers.has(base.requester_id)) {
    throw new Error('requester_id cannot be an approver');
  }

  const windowMs = Date.parse(base.elevation_expires_at) - Date.parse(base.elevation_starts_at);
  const maxWindowMs = base.requested_duration_seconds * 1_000 + BREAK_GLASS_WINDOW_TOLERANCE_MS;
  if (windowMs > maxWindowMs) {
    throw new Error(
      'elevation window (elevation_expires_at - elevation_starts_at) exceeds requested_duration_seconds',
    );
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

export function parseBreakGlassGrantDispatchResponse(
  raw: unknown,
): BreakGlassGrantDispatchResponse {
  if (!isRecord(raw)) {
    throw new Error('BreakGlassGrantDispatchResponse must be an object');
  }
  assertAllowedKeys(raw, GRANT_DISPATCH_RESPONSE_KEYS, 'BreakGlassGrantDispatchResponse');
  if (raw.status !== 'granted') {
    throw new Error('status must be granted');
  }
  if (typeof raw.expires_in !== 'number' || !Number.isInteger(raw.expires_in) || raw.expires_in < 0) {
    throw new Error('expires_in must be a non-negative integer');
  }
  if (typeof raw.reissued !== 'boolean') {
    throw new Error('reissued must be a boolean');
  }
  return {
    request_id: parseUuid(raw.request_id, 'request_id'),
    tenant_id: parseUuid(raw.tenant_id, 'tenant_id'),
    requester_id: parseUuid(raw.requester_id, 'requester_id'),
    status: 'granted',
    expires_in: raw.expires_in,
    reissued: raw.reissued,
  };
}

export function parseBreakGlassClaimResponse(raw: unknown): BreakGlassClaimResponse {
  if (!isRecord(raw)) {
    throw new Error('BreakGlassClaimResponse must be an object');
  }
  assertAllowedKeys(raw, CLAIM_RESPONSE_KEYS, 'BreakGlassClaimResponse');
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
  if (typeof raw.reissued !== 'boolean') {
    throw new Error('reissued must be a boolean');
  }
  return {
    token,
    token_type: BREAK_GLASS_TOKEN_TYPE,
    expires_in: raw.expires_in,
    request_id: parseUuid(raw.request_id, 'request_id'),
    tenant_id: parseUuid(raw.tenant_id, 'tenant_id'),
    reissued: raw.reissued,
  };
}
