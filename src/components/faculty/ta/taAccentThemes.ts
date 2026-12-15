export type TaAccentKey = 'gold' | 'cyan' | 'emerald' | 'violet' | 'rose';

export interface TaAccentOption {
  key: TaAccentKey;
  label: string;
  swatch: string;
  gradient: string;
  glow: string;
  checkInk: string;
}

export const TA_ACCENT_OPTIONS: TaAccentOption[] = [
  {
    key: 'cyan',
    label: 'Blue',
    swatch: '#3B82F6',
    gradient: 'linear-gradient(180deg, #60A5FA 0%, #3B82F6 55%, #2563EB 100%)',
    glow: 'rgba(59, 130, 246, 0.24)',
    checkInk: '#FFFFFF',
  },
  {
    key: 'gold',
    label: 'Amber',
    swatch: '#F59E0B',
    gradient: 'linear-gradient(180deg, #FBBF24 0%, #F59E0B 55%, #D97706 100%)',
    glow: 'rgba(245, 158, 11, 0.22)',
    checkInk: '#0B122A',
  },
  {
    key: 'emerald',
    label: 'Mint',
    swatch: '#10B981',
    gradient: 'linear-gradient(180deg, #34D399 0%, #10B981 55%, #059669 100%)',
    glow: 'rgba(16, 185, 129, 0.22)',
    checkInk: '#FFFFFF',
  },
  {
    key: 'violet',
    label: 'Violet',
    swatch: '#8B5CF6',
    gradient: 'linear-gradient(180deg, #A78BFA 0%, #8B5CF6 55%, #7C3AED 100%)',
    glow: 'rgba(139, 92, 246, 0.22)',
    checkInk: '#FFFFFF',
  },
  {
    key: 'rose',
    label: 'Red',
    swatch: '#EF4444',
    gradient: 'linear-gradient(180deg, #F87171 0%, #EF4444 55%, #DC2626 100%)',
    glow: 'rgba(239, 68, 68, 0.24)',
    checkInk: '#FFFFFF',
  },
];

const STORAGE_KEY = 'uec-ta-accent-by-member-v2';
const VALID_KEYS = new Set<TaAccentKey>(TA_ACCENT_OPTIONS.map((o) => o.key));

export function getDefaultTaAccentForCourse(_courseCode?: string): TaAccentKey {
  return 'cyan';
}

function buildAccentStorageKey(memberId: string, courseCode?: string): string {
  const code = (courseCode ?? '').trim().toUpperCase();
  return code ? `${memberId}:${code}` : memberId;
}

export function loadTaAccentForMember(memberId: string, courseCode?: string): TaAccentKey {
  const fallback = getDefaultTaAccentForCourse(courseCode);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const key = buildAccentStorageKey(memberId, courseCode);
    const candidate = parsed?.[key] as TaAccentKey | undefined;
    if (candidate && VALID_KEYS.has(candidate)) {
      return candidate;
    }
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

export function saveTaAccentForMember(
  memberId: string,
  accent: TaAccentKey,
  courseCode?: string
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[buildAccentStorageKey(memberId, courseCode)] = accent;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage write errors
  }
}
