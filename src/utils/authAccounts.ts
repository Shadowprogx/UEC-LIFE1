import type { UserRole } from '../data/facultyPortalData';

export const DEFAULT_FACULTY_NAME = 'Computer Science & AI';
const STORAGE_KEY = 'uec-life-registered-accounts-v1';

export interface RegistrationFormInput {
  role: UserRole;
  fullName: string;
  universityId: string;
  email: string;
  faculty: string;
  password: string;
  confirmPassword: string;
}

export interface RegisteredAccount {
  role: UserRole;
  fullName: string;
  universityId: string;
  email: string;
  faculty: string;
  passwordHash: string;
  createdAt: string;
}

export type RegistrationField =
  | 'fullName'
  | 'universityId'
  | 'email'
  | 'faculty'
  | 'password'
  | 'confirmPassword';

export type RegistrationValidationResult =
  | {
      ok: true;
      account: RegisteredAccount;
    }
  | {
      ok: false;
      field: RegistrationField;
      error: string;
    };

/**
 * Deterministic lightweight hash so raw passwords are never written to storage.
 */
export function hashPassword(password: string, salt: string): string {
  const normalized = `${salt.trim().toLowerCase()}::${password}`;
  let h1 = 0xdeadbeef ^ normalized.length;
  let h2 = 0x41c6ce57 ^ normalized.length;
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}

export function normalizeUniversityId(role: UserRole, rawValue: string): string {
  if (role === 'Student') {
    return rawValue.replace(/\D/g, '');
  }
  return rawValue.trim().toUpperCase();
}

export function validateRegistrationForm(
  input: RegistrationFormInput,
  existingAccounts: RegisteredAccount[] = []
): RegistrationValidationResult {
  const fullName = input.fullName.trim().replace(/\s+/g, ' ');
  if (fullName.length < 3) {
    return {
      ok: false,
      field: 'fullName',
      error: 'Please enter your full name (at least 3 characters).',
    };
  }

  const cleanedId = normalizeUniversityId(input.role, input.universityId);
  if (!cleanedId) {
    const roleIdLabel =
      input.role === 'Doctor'
        ? 'Faculty'
        : input.role === 'Teaching Assistant'
          ? 'TA'
          : 'University';
    return {
      ok: false,
      field: 'universityId',
      error:
        input.role === 'Student'
          ? 'Please enter your University ID using numbers only.'
          : `Please enter your ${roleIdLabel} ID.`,
    };
  }

  if (input.role === 'Student' && !/^\d{5,12}$/.test(cleanedId)) {
    return {
      ok: false,
      field: 'universityId',
      error: 'University ID must be 5 to 12 digits (numbers only).',
    };
  }

  if (input.role !== 'Student' && cleanedId.length < 3) {
    return {
      ok: false,
      field: 'universityId',
      error: 'Please enter a valid Faculty or TA ID.',
    };
  }

  const email = input.email.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter a valid University Email address.',
    };
  }

  const faculty = input.faculty.trim();
  if (faculty.length < 2) {
    return {
      ok: false,
      field: 'faculty',
      error: 'Please enter your faculty or department.',
    };
  }

  if (input.password.length < 6) {
    return {
      ok: false,
      field: 'password',
      error: 'Password must be at least 6 characters long.',
    };
  }

  if (input.password !== input.confirmPassword) {
    return {
      ok: false,
      field: 'confirmPassword',
      error: 'Passwords do not match. Please re-enter to confirm.',
    };
  }

  const duplicate = existingAccounts.find(
    (acc) =>
      acc.universityId.toLowerCase() === cleanedId.toLowerCase() &&
      acc.role === input.role
  );
  if (duplicate) {
    return {
      ok: false,
      field: 'universityId',
      error: 'An account with this ID is already registered. Try logging in.',
    };
  }

  return {
    ok: true,
    account: {
      role: input.role,
      fullName,
      universityId: cleanedId,
      email,
      faculty,
      passwordHash: hashPassword(input.password, cleanedId),
      createdAt: new Date().toISOString(),
    },
  };
}

export function findRegisteredAccount(
  accounts: RegisteredAccount[],
  role: UserRole,
  universityId: string
): RegisteredAccount | undefined {
  const normalized = normalizeUniversityId(role, universityId).toLowerCase();
  if (!normalized) return undefined;
  return accounts.find(
    (acc) =>
      acc.role === role && acc.universityId.toLowerCase() === normalized
  );
}

export function verifyRegisteredPassword(
  account: RegisteredAccount,
  password: string
): boolean {
  if (!password) return false;
  return hashPassword(password, account.universityId) === account.passwordHash;
}

export function loadRegisteredAccounts(): RegisteredAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RegisteredAccount =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.universityId === 'string' &&
            typeof item.fullName === 'string' &&
            typeof item.email === 'string' &&
            typeof item.faculty === 'string' &&
            typeof item.passwordHash === 'string' &&
            (item.role === 'Student' ||
              item.role === 'Doctor' ||
              item.role === 'Teaching Assistant')
        )
    );
  } catch {
    return [];
  }
}

export function persistRegisteredAccounts(accounts: RegisteredAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota / private mode errors cleanly
  }
}
