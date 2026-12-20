import { hash, verify } from '@node-rs/argon2';

export const MIN_PASSWORD_LENGTH = 12;

/**
 * OWASP-recommended argon2id parameters via @node-rs/argon2 (memoryCost in KiB).
 */
const ARGON2_OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

let cachedDummyHash: Promise<string> | null = null;

/**
 * Hash a plaintext password with argon2id. Never log the input or output.
 */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

/**
 * Constant-time argon2id verification. Returns false on any malformed hash or mismatch.
 */
export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/**
 * Dummy hash used when an email does not exist so timing matches a real verification.
 * Generated lazily once per process from a fixed non-secret placeholder string.
 */
export function getDummyPasswordHash(): Promise<string> {
  if (!cachedDummyHash) {
    cachedDummyHash = hashPassword('__mann_portfolio_timing_equalizer__');
  }
  return cachedDummyHash;
}
