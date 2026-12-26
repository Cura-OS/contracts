/** Consumer projection of credential-core's v1 shift and punch decision. */
interface CredentialEntry {
  readonly credentialTypeId: string;
  readonly expiresAt: string | null;
  readonly daysRemaining: number | null;
}

export interface CredentialGateBlocker extends CredentialEntry {
  readonly reason: 'missing' | 'expired';
  readonly credentialId: string | null;
}

export interface CredentialGateWarning extends CredentialEntry {
  readonly tier: 'expiring-30' | 'expiring-14';
  readonly credentialId: string;
}

export interface CredentialGateDecision {
  readonly allowed: boolean;
  readonly blocking: readonly CredentialGateBlocker[];
  readonly warnings: readonly CredentialGateWarning[];
}

function malformed(): never {
  throw new Error('credential gate returned a malformed decision');
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function parseCredentialGateDecision(
  value: unknown,
  request: { readonly subjectRef: string; readonly requiredTypeIds: readonly string[] },
): CredentialGateDecision {
  // The producer de-duplicates requirements. A partial evaluation cannot clear a shift.
  const required = new Set(request.requiredTypeIds);
  if (!record(value) || value.contractVersion !== 'v1' || value.subjectRef !== request.subjectRef ||
      !Array.isArray(value.requiredTypeIds) || value.requiredTypeIds.length !== required.size ||
      new Set(value.requiredTypeIds).size !== required.size ||
      !value.requiredTypeIds.every((id: unknown) => text(id) && required.has(id)) ||
      !Array.isArray(value.blocking) || !Array.isArray(value.warnings) ||
      value.allowed !== (value.blocking.length === 0)) return malformed();

  function entry(row: Record<string, unknown>): CredentialEntry {
    const { credentialTypeId, expiresAt, daysRemaining } = row;
    if (!text(credentialTypeId) || !required.delete(credentialTypeId) ||
        !(expiresAt === null || text(expiresAt)) ||
        !(daysRemaining === null || (typeof daysRemaining === 'number' && Number.isSafeInteger(daysRemaining)))) {
      return malformed();
    }
    return { credentialTypeId, expiresAt, daysRemaining };
  }

  const blocking = value.blocking.map((row: unknown): CredentialGateBlocker => {
    if (!record(row)) return malformed();
    const { credentialId, reason } = row;
    if (reason === 'missing' && credentialId === null) return { ...entry(row), credentialId, reason };
    if (reason === 'expired' && text(credentialId)) return { ...entry(row), credentialId, reason };
    return malformed();
  });
  const warnings = value.warnings.map((row: unknown): CredentialGateWarning => {
    if (!record(row)) return malformed();
    const { credentialId, tier } = row;
    if (!text(credentialId) || (tier !== 'expiring-30' && tier !== 'expiring-14')) return malformed();
    return { ...entry(row), credentialId, tier };
  });
  return { allowed: value.allowed, blocking, warnings };
}
