/**
 * Shared wire contract for break-glass emergency privilege elevation between
 * workflow-core-service (producer) and identity-service (consumer/issuer).
 *
 * Single source of truth for event names, HTTP paths, command-token header,
 * strict non-wildcard entity-scoped clinical entries, fixed reason/rejection
 * codes, opaque overlay references (no free-text PHI in workflow events),
 * ADR-0328 point 12 leader-or-timeout quorum proof, approval/window bounds,
 * and exact dispatch vs requester-claim response shapes.
 */

export const BREAK_GLASS_REQUESTED_EVENT = 'curaos.security.break-glass.requested.v1';
export const BREAK_GLASS_REQUEST_VIEWED_EVENT =
  'curaos.security.break-glass.request-viewed.v1';
export const BREAK_GLASS_APPROVAL_RECORDED_EVENT =
  'curaos.security.break-glass.approval-recorded.v1';
export const BREAK_GLASS_CLINICIAN_OBJECTION_RECORDED_EVENT =
  'curaos.security.break-glass.clinician-objection-recorded.v1';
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
export const BREAK_GLASS_REVIEW_OVERDUE_EVENT = 'curaos.security.break-glass.review-overdue.v1';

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
export const BREAK_GLASS_DEFAULT_LEADER_WAIT_SECONDS = 300;
export const BREAK_GLASS_MAX_LEADER_WAIT_SECONDS = 3_600;

export const BREAK_GLASS_PARTICIPANT_ROLES = [
  'clinician',
  'tenant-admin',
  'break-glass-admin',
] as const;
export type BreakGlassParticipantRole = (typeof BREAK_GLASS_PARTICIPANT_ROLES)[number];

export const DEFAULT_BREAK_GLASS_LEADER_ROLES: readonly BreakGlassParticipantRole[] = [
  'break-glass-admin',
  'tenant-admin',
];

export const BREAK_GLASS_APPROVAL_BASES = [
  'leader_quorum',
  'leader_timeout_clinician_quorum',
] as const;
export type BreakGlassApprovalBasis = (typeof BREAK_GLASS_APPROVAL_BASES)[number];

/** Fixed reason codes stored in the event log; free-text clinical notes live in the overlay. */
export const BREAK_GLASS_REASON_CODES = [
  'life_threatening_emergency',
  'unconscious_patient',
  'imminent_harm',
  'acute_clinical_deterioration',
  'trauma_resuscitation',
  'medication_safety_check',
  'break_glass_clinical_override',
] as const;
export type BreakGlassReasonCode = (typeof BREAK_GLASS_REASON_CODES)[number];

export const BREAK_GLASS_EMERGENCY_CATEGORIES = [
  'patient_safety',
  'clinical_emergency',
  'trauma',
  'medication_safety',
  'critical_care',
] as const;
export type BreakGlassEmergencyCategory = (typeof BREAK_GLASS_EMERGENCY_CATEGORIES)[number];

export const BREAK_GLASS_SCOPE_ACTIONS = [
  'read',
  'write',
  'create',
  'update',
  'order',
  'dispense',
  'administer',
  'export',
] as const;
export type BreakGlassScopeAction = (typeof BREAK_GLASS_SCOPE_ACTIONS)[number];

export const BREAK_GLASS_JUSTIFICATION_CODES = [
  'verified_clinical_emergency',
  'verified_patient_safety_need',
  'verified_on_call_escalation',
  'verified_leader_override',
] as const;
export type BreakGlassJustificationCode = (typeof BREAK_GLASS_JUSTIFICATION_CODES)[number];

export const BREAK_GLASS_REJECTION_CODES = [
  'not_an_emergency',
  'less_intrusive_option_available',
  'scope_too_broad',
  'invalid_patient_context',
  'duplicate_request',
  'policy_non_compliant',
] as const;
export type BreakGlassRejectionCode = (typeof BREAK_GLASS_REJECTION_CODES)[number];

export const BREAK_GLASS_REVIEW_REASON_CODES = [
  'automatic_expiry',
  'manual_early_end',
  'leader_revocation',
] as const;
export type BreakGlassReviewReasonCode = (typeof BREAK_GLASS_REVIEW_REASON_CODES)[number];

const REASON_CODE_SET: ReadonlySet<string> = new Set(BREAK_GLASS_REASON_CODES);
const EMERGENCY_CATEGORY_SET: ReadonlySet<string> = new Set(BREAK_GLASS_EMERGENCY_CATEGORIES);
const SCOPE_ACTION_SET: ReadonlySet<string> = new Set(BREAK_GLASS_SCOPE_ACTIONS);
const PARTICIPANT_ROLE_SET: ReadonlySet<string> = new Set(BREAK_GLASS_PARTICIPANT_ROLES);
const DEFAULT_LEADER_ROLE_SET: ReadonlySet<string> = new Set(DEFAULT_BREAK_GLASS_LEADER_ROLES);
const APPROVAL_BASIS_SET: ReadonlySet<string> = new Set(BREAK_GLASS_APPROVAL_BASES);
const REVIEW_REASON_CODE_SET: ReadonlySet<string> = new Set(BREAK_GLASS_REVIEW_REASON_CODES);

/**
 * Opaque overlay reference pattern (`<namespace>:<id>` with no whitespace or
 * free-text prose). Free-text clinical reason or patient details live in the
 * encrypted overlay, never in workflow-core's event log.
 */
const OPAQUE_REF_RE = /^[a-z][a-z0-9_.-]{0,31}:[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export function isBreakGlassOpaqueRef(value: string): boolean {
  return OPAQUE_REF_RE.test(value);
}

export function assertBreakGlassOpaqueRef(value: unknown, field: string): string {
  if (typeof value !== 'string' || !OPAQUE_REF_RE.test(value)) {
    throw new Error(
      `${field} must be an opaque reference (<namespace>:<id> without free text or spaces)`,
    );
  }
  return value;
}

/**
 * Explicit allowlist of non-entity resources that do NOT require a concrete
 * `<type>/<id>` or `<type>:<id>` qualifier. Kept intentionally empty by default
 * (fail-closed): EVERY resource must bind to a specific patient or record id
 * unless a non-patient operational resource is explicitly justified here.
 */
export const BREAK_GLASS_UNSCOPED_RESOURCE_ALLOWLIST: ReadonlyMap<string, string> = new Map();

export interface BreakGlassScopeEntry {
  readonly resource: string;
  readonly actions: readonly string[];
}

export interface BreakGlassApprovalProof {
  readonly approver_id: string;
  readonly role: BreakGlassParticipantRole;
  readonly is_leader: boolean;
  readonly approved_at: string;
}

export interface BreakGlassElevationRequestedEvent {
  readonly type: typeof BREAK_GLASS_ELEVATION_REQUESTED_EVENT;
  readonly request_id: string;
  readonly tenant_id: string;
  readonly requester_id: string;
  readonly reason: BreakGlassReasonCode;
  readonly reason_ref: string;
  readonly emergency_category: BreakGlassEmergencyCategory;
  readonly resource_scope: readonly BreakGlassScopeEntry[];
  readonly requested_duration_seconds: number;
  readonly requested_at: string;
  readonly leader_wait_seconds: number;
  readonly approval_basis: BreakGlassApprovalBasis;
  readonly approvals: readonly BreakGlassApprovalProof[];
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
  readonly reason_ref?: string;
  readonly emergency_category: string;
  readonly resource_scope: readonly BreakGlassScopeEntry[];
  readonly requested_duration_seconds: number;
  readonly approver_ids: readonly string[];
  readonly approval_expires_at?: string;
  readonly elevation_starts_at: string;
  readonly elevation_expires_at: string;
  readonly expired_at?: string;
  readonly revoked_by_leader_id?: string;
  readonly revocation_reason_code?: BreakGlassReviewReasonCode;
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
  'reason_ref',
  'emergency_category',
  'resource_scope',
  'requested_duration_seconds',
  'requested_at',
  'leader_wait_seconds',
  'approval_basis',
  'approvals',
  'approver_ids',
  'approval_expires_at',
  'elevation_starts_at',
  'elevation_expires_at',
  'correlation_id',
  'lifecycle_state',
]);

const EXPIRED_KEYS = new Set([
  ...ELEVATION_REQUESTED_KEYS,
  'expired_at',
  'revoked_by_leader_id',
  'revocation_reason_code',
]);

const APPROVAL_PROOF_KEYS = new Set(['approver_id', 'role', 'is_leader', 'approved_at']);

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
 * Fail-closed resource scoping: EVERY resource MUST include a concrete entity
 * or patient identifier (`<type>/<id>` or `<type>:<id>`) unless explicitly
 * listed in `BREAK_GLASS_UNSCOPED_RESOURCE_ALLOWLIST` with a documented reason.
 */
export function assertBreakGlassResourceScoped(resource: string): void {
  const normalizedLower = resource.toLowerCase();
  if (BREAK_GLASS_UNSCOPED_RESOURCE_ALLOWLIST.has(normalizedLower)) {
    return;
  }
  const slash = resource.indexOf('/');
  const colon = resource.indexOf(':');
  const sepIndex =
    slash === -1 ? colon : colon === -1 ? slash : Math.min(slash, colon);
  if (sepIndex <= 0) {
    throw new Error(
      `resource "${resource}" must include a specific patient or record id (e.g. ${resource}/<id>)`,
    );
  }
  const base = resource.slice(0, sepIndex).trim();
  const qualifier = resource.slice(sepIndex + 1).trim();
  if (
    base.length === 0 ||
    /\s/.test(base) ||
    qualifier.length === 0 ||
    /\s/.test(qualifier) ||
    qualifier.includes('*') ||
    qualifier.toLowerCase() === 'all'
  ) {
    throw new Error(
      `resource "${resource}" must specify a concrete patient or record id`,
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
      if (!allowLegacy) {
        if (normalized.includes('*')) {
          throw new Error('wildcard scopes are not allowed');
        }
        if (!SCOPE_ACTION_SET.has(normalized)) {
          throw new Error(
            `resource_scope.actions[] "${normalized}" must be a fixed action code: ${BREAK_GLASS_SCOPE_ACTIONS.join(', ')}`,
          );
        }
      }
      actions.push(normalized);
    }
    out.push({ resource, actions });
  }
  return out;
}

function parseApprovals(
  raw: unknown,
  leaderRoles: ReadonlySet<string>,
): readonly BreakGlassApprovalProof[] {
  if (
    !Array.isArray(raw) ||
    raw.length < BREAK_GLASS_MIN_APPROVERS ||
    raw.length > BREAK_GLASS_MAX_APPROVERS
  ) {
    throw new Error(
      `approvals must contain ${BREAK_GLASS_MIN_APPROVERS}..${BREAK_GLASS_MAX_APPROVERS} entries`,
    );
  }
  const seen = new Set<string>();
  const out: BreakGlassApprovalProof[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      throw new Error('approvals entry must be an object');
    }
    assertAllowedKeys(entry, APPROVAL_PROOF_KEYS, 'approvals entry');
    const approverId = parseUuid(entry.approver_id, 'approvals[].approver_id');
    if (seen.has(approverId)) {
      throw new Error('approvals must contain distinct approver_ids');
    }
    seen.add(approverId);
    if (typeof entry.role !== 'string' || !PARTICIPANT_ROLE_SET.has(entry.role)) {
      throw new Error(`approvals[].role "${String(entry.role)}" is not a valid participant role`);
    }
    if (typeof entry.is_leader !== 'boolean') {
      throw new Error('approvals[].is_leader must be a boolean');
    }
    const roleIsLeader = leaderRoles.has(entry.role);
    if (entry.is_leader !== roleIsLeader) {
      throw new Error('approvals[].is_leader conflicts with approvals[].role');
    }
    const approvedAt = parseIsoDatetime(entry.approved_at, 'approvals[].approved_at');
    out.push({
      approver_id: approverId,
      role: entry.role as BreakGlassParticipantRole,
      is_leader: entry.is_leader,
      approved_at: approvedAt,
    });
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
  options: {
    readonly leaderRoles?: readonly string[];
    readonly minLeaderWaitSeconds?: number;
    readonly now?: Date;
  } = {},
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
  if (!REASON_CODE_SET.has(base.reason)) {
    throw new Error(
      `reason must be a fixed break-glass reason code (no free text): ${BREAK_GLASS_REASON_CODES.join(', ')}`,
    );
  }
  if (!EMERGENCY_CATEGORY_SET.has(base.emergency_category)) {
    throw new Error(
      `emergency_category must be a fixed code (no free text): ${BREAK_GLASS_EMERGENCY_CATEGORIES.join(', ')}`,
    );
  }
  const correlationId = parseUuid(base.correlation_id, 'correlation_id');
  const reasonRef = assertBreakGlassOpaqueRef(obj.reason_ref, 'reason_ref');

  const requestedAt = parseIsoDatetime(obj.requested_at, 'requested_at');
  const leaderWaitSeconds = obj.leader_wait_seconds;
  if (
    typeof leaderWaitSeconds !== 'number' ||
    !Number.isInteger(leaderWaitSeconds) ||
    leaderWaitSeconds <= 0 ||
    leaderWaitSeconds > BREAK_GLASS_MAX_LEADER_WAIT_SECONDS
  ) {
    throw new Error(
      `leader_wait_seconds must be an integer between 1 and ${BREAK_GLASS_MAX_LEADER_WAIT_SECONDS}`,
    );
  }
  if (typeof obj.approval_basis !== 'string' || !APPROVAL_BASIS_SET.has(obj.approval_basis)) {
    throw new Error(
      `approval_basis must be one of: ${BREAK_GLASS_APPROVAL_BASES.join(', ')}`,
    );
  }
  const approvalBasis = obj.approval_basis as BreakGlassApprovalBasis;
  const leaderRoleSet = options.leaderRoles
    ? new Set(options.leaderRoles)
    : DEFAULT_LEADER_ROLE_SET;
  const approvals = parseApprovals(obj.approvals, leaderRoleSet);

  const distinctApprovers = new Set(base.approver_ids);
  if (distinctApprovers.size < BREAK_GLASS_MIN_APPROVERS) {
    throw new Error(
      `approver_ids must contain at least ${BREAK_GLASS_MIN_APPROVERS} distinct approvers`,
    );
  }
  if (distinctApprovers.has(base.requester_id)) {
    throw new Error('requester_id cannot be an approver');
  }
  const proofIds = new Set(approvals.map((a) => a.approver_id));
  if (
    proofIds.size !== distinctApprovers.size ||
    [...proofIds].some((id) => !distinctApprovers.has(id))
  ) {
    throw new Error('approvals[].approver_id must match approver_ids exactly');
  }

  const requestedAtMs = Date.parse(requestedAt);
  const startsMs = Date.parse(base.elevation_starts_at);
  const expiresMs = Date.parse(base.elevation_expires_at);
  if (startsMs < requestedAtMs) {
    throw new Error('elevation_starts_at cannot precede requested_at');
  }
  for (const approval of approvals) {
    if (Date.parse(approval.approved_at) < requestedAtMs) {
      throw new Error('approvals[].approved_at cannot precede requested_at');
    }
  }

  const hasLeader = approvals.some((a) => a.is_leader && leaderRoleSet.has(a.role));
  const minLeaderWait = options.minLeaderWaitSeconds ?? BREAK_GLASS_DEFAULT_LEADER_WAIT_SECONDS;
  if (approvalBasis === 'leader_quorum') {
    if (!hasLeader) {
      throw new Error('leader_quorum requires at least one approver with a leader role');
    }
  } else {
    if (leaderWaitSeconds < minLeaderWait) {
      throw new Error(
        `leader_wait_seconds (${leaderWaitSeconds}) is shorter than policy minimum (${minLeaderWait})`,
      );
    }
    const effectiveWaitSeconds = Math.max(leaderWaitSeconds, minLeaderWait);
    const leaderTimeoutAtMs = requestedAtMs + effectiveWaitSeconds * 1_000;
    if (startsMs < leaderTimeoutAtMs) {
      throw new Error(
        'leader_timeout_clinician_quorum cannot activate before leader_wait_seconds has elapsed since requested_at',
      );
    }
    if (options.now && options.now.getTime() < leaderTimeoutAtMs) {
      throw new Error(
        'leader_timeout_clinician_quorum is not yet eligible according to server clock',
      );
    }
  }

  const windowMs = expiresMs - startsMs;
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
    reason: base.reason as BreakGlassReasonCode,
    reason_ref: reasonRef,
    emergency_category: base.emergency_category as BreakGlassEmergencyCategory,
    correlation_id: correlationId,
    requested_at: requestedAt,
    leader_wait_seconds: leaderWaitSeconds,
    approval_basis: approvalBasis,
    approvals,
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
  const reasonRef =
    obj.reason_ref === undefined
      ? undefined
      : assertBreakGlassOpaqueRef(obj.reason_ref, 'reason_ref');
  const revokedByLeaderId =
    obj.revoked_by_leader_id === undefined
      ? undefined
      : parseUuid(obj.revoked_by_leader_id, 'revoked_by_leader_id');
  let revocationReasonCode: BreakGlassReviewReasonCode | undefined;
  if (obj.revocation_reason_code !== undefined) {
    if (
      typeof obj.revocation_reason_code !== 'string' ||
      !REVIEW_REASON_CODE_SET.has(obj.revocation_reason_code)
    ) {
      throw new Error(
        `revocation_reason_code must be one of: ${BREAK_GLASS_REVIEW_REASON_CODES.join(', ')}`,
      );
    }
    revocationReasonCode = obj.revocation_reason_code as BreakGlassReviewReasonCode;
  }
  return {
    type: BREAK_GLASS_EXPIRED_EVENT,
    lifecycle_state: 'expired',
    ...base,
    ...(reasonRef !== undefined ? { reason_ref: reasonRef } : {}),
    ...(expiredAt !== undefined ? { expired_at: expiredAt } : {}),
    ...(revokedByLeaderId !== undefined ? { revoked_by_leader_id: revokedByLeaderId } : {}),
    ...(revocationReasonCode !== undefined ? { revocation_reason_code: revocationReasonCode } : {}),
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
