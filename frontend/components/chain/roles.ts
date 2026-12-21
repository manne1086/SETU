import { keccak256, toHex } from 'viem';

const ROLE_LABELS = {
  INVESTIGATOR_ROLE: 'Investigator',
  SUPERVISOR_ROLE: 'Supervisor',
  VASP_OFFICER_ROLE: 'Exchange officer',
  VERIFIER_ROLE: 'Verifier',
} as const;

export type RoleName = keyof typeof ROLE_LABELS;

const ROLE_NAMES = Object.keys(ROLE_LABELS) as RoleName[];

/** INTERFACES.md does not fix the format of `role`, so accept the name or its bytes32 hash. */
export function parseRole(role: string): RoleName | null {
  return ROLE_NAMES.find((name) => role === name || role.toLowerCase() === keccak256(toHex(name))) ?? null;
}

export const roleLabel = (role: RoleName) => ROLE_LABELS[role];
