import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  User,
  UserCheck,
} from 'lucide-react';
import type { UserRole } from '../data/facultyPortalData';
import {
  DEFAULT_FACULTY_NAME,
  RegisteredAccount,
  RegistrationField,
  validateRegistrationForm,
} from '../utils/authAccounts';

interface RegisterScreenProps {
  existingAccounts: RegisteredAccount[];
  onRegister: (account: RegisteredAccount) => void;
  onBackToLogin: () => void;
}

const ROLE_OPTIONS: {
  value: UserRole;
  label: string;
  idPlaceholder: string;
  icon: typeof GraduationCap;
}[] = [
  {
    value: 'Student',
    label: 'Student',
    idPlaceholder: 'University ID (Numbers Only)',
    icon: GraduationCap,
  },
  {
    value: 'Doctor',
    label: 'Doctor',
    idPlaceholder: 'Faculty ID (e.g. DR-106)',
    icon: BookOpen,
  },
  {
    value: 'Teaching Assistant',
    label: 'Teaching Assistant',
    idPlaceholder: 'TA ID (e.g. TA-208)',
    icon: UserCheck,
  },
];

const FACULTY_OPTIONS: string[] = [
  'Computer Science & AI',
  'Engineering',
  'Business & Economics',
  'Pharmacy',
  'Dentistry',
  'Physical Therapy',
  'Mass Communication',
  'Applied Arts',
  'Architecture',
];

export function RegisterScreen({
  existingAccounts,
  onRegister,
  onBackToLogin,
}: RegisterScreenProps) {
  const [role, setRole] = useState<UserRole>('Student');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [facultyMenuOpen, setFacultyMenuOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [email, setEmail] = useState('');
  const [faculty, setFaculty] = useState(DEFAULT_FACULTY_NAME);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<RegistrationField | null>(null);

  const roleDropdownRef = useRef<HTMLDivElement>(null);
  const facultyDropdownRef = useRef<HTMLDivElement>(null);

  const activeRoleMeta =
    ROLE_OPTIONS.find((opt) => opt.value === role) || ROLE_OPTIONS[0];
  const ActiveRoleIcon = activeRoleMeta.icon;

  useEffect(() => {
    if (!roleMenuOpen && !facultyMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        roleMenuOpen &&
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(event.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
      if (
        facultyMenuOpen &&
        facultyDropdownRef.current &&
        !facultyDropdownRef.current.contains(event.target as Node)
      ) {
        setFacultyMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
        setFacultyMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [roleMenuOpen, facultyMenuOpen]);

  const clearFieldError = (field: RegistrationField) => {
    if (errorField === field) {
      setErrorField(null);
      setErrorMessage(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateRegistrationForm(
      {
        role,
        fullName,
        universityId,
        email,
        faculty,
        password,
        confirmPassword,
      },
      existingAccounts
    );

    if (!validation.ok) {
      setErrorField(validation.field);
      setErrorMessage(validation.error);
      return;
    }

    setErrorField(null);
    setErrorMessage(null);
    onRegister(validation.account);
  };

  const fieldBorder = (field: RegistrationField) =>
    errorField === field
      ? '1px solid rgba(252, 165, 165, 0.78)'
      : '1px solid rgba(255, 255, 255, 0.24)';

  return (
    <div
      data-no-tactile="true"
      className="relative flex flex-col w-full min-h-screen min-h-dvh overflow-x-hidden select-none"
      style={{
        background: 'linear-gradient(180deg, #0E1B54 0%, #1D1F60 48%, #3B196C 100%)',
      }}
    >
      {/* Top Bar */}
      <header className="relative z-10 flex items-center gap-2 px-5 pt-4 pb-2">
        <button
          type="button"
          onClick={onBackToLogin}
          aria-label="Back to Login"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-white/95 hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAEEBE]"
        >
          <ArrowLeft className="w-[21px] h-[21px]" strokeWidth={2} />
        </button>
        <h1 className="text-white font-sans font-medium text-[19px] tracking-[0.005em] leading-tight">
          Create Account
        </h1>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex flex-col items-center px-6 pt-3 pb-10 w-full flex-1">
        {/* Official UEC Logo */}
        <img
          src="/assets/aistudio/uec_logo_official_d32b3238.png"
          alt="University of East Capital"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="w-[158px] h-auto object-contain select-none pointer-events-none mb-7"
        />

        {/* Registration Form */}
        <form onSubmit={handleSubmit} noValidate className="w-full space-y-[12px]">
          {/* 1. Role Dropdown */}
          <div ref={roleDropdownRef} className="w-full">
            <div
              className="w-full rounded-[10px] overflow-hidden transition-all duration-200"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: roleMenuOpen
                  ? '1px solid rgba(250, 238, 190, 0.48)'
                  : '1px solid rgba(255, 255, 255, 0.24)',
                backdropFilter: 'blur(6px)',
              }}
            >
              <button
                type="button"
                onClick={() => setRoleMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={roleMenuOpen}
                aria-label="Select account role"
                className="w-full h-[48px] px-4 flex items-center justify-between gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FAEEBE]"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <ActiveRoleIcon
                    className="w-[18px] h-[18px] text-[#FAEEBE] shrink-0"
                    strokeWidth={1.7}
                  />
                  <span className="text-white text-[14px] font-sans font-medium truncate">
                    {activeRoleMeta.label}
                  </span>
                </span>
                <ChevronDown
                  className="w-[18px] h-[18px] text-[#FAEEBE]/90 shrink-0 transition-transform duration-200"
                  style={{
                    transform: roleMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                  strokeWidth={1.85}
                />
              </button>

              <div
                className="grid transition-[grid-template-rows] duration-200 ease-out"
                style={{ gridTemplateRows: roleMenuOpen ? '1fr' : '0fr' }}
              >
                <div className="overflow-hidden">
                  <div
                    role="listbox"
                    aria-label="Account roles"
                    className="border-t border-white/15 divide-y divide-white/10"
                  >
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = role === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          tabIndex={roleMenuOpen ? 0 : -1}
                          onClick={() => {
                            if (role !== opt.value) {
                              setRole(opt.value);
                              setUniversityId('');
                              clearFieldError('universityId');
                            }
                            setRoleMenuOpen(false);
                          }}
                          className="w-full h-[44px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:bg-white/10"
                          style={{
                            backgroundColor: isSelected
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'transparent',
                          }}
                        >
                          <span className="flex items-center gap-3.5 min-w-0">
                            <Icon
                              className="w-[17px] h-[17px] shrink-0"
                              style={{
                                color: isSelected
                                  ? '#FAEEBE'
                                  : 'rgba(255, 255, 255, 0.78)',
                              }}
                              strokeWidth={1.75}
                            />
                            <span
                              className="text-[14px] font-sans font-medium truncate"
                              style={{ color: isSelected ? '#FAEEBE' : '#FFFFFF' }}
                            >
                              {opt.label}
                            </span>
                          </span>
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-[#FAEEBE] shrink-0"
                              strokeWidth={2.2}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Full Name */}
          <div
            className="w-full h-[48px] rounded-[10px] px-4 flex items-center gap-3.5 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: fieldBorder('fullName'),
              backdropFilter: 'blur(5px)',
            }}
          >
            <User className="w-[18px] h-[18px] text-[#FAEEBE]/85 shrink-0" strokeWidth={1.65} />
            <input
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError('fullName');
              }}
              placeholder="Full Name"
              aria-label="Full Name"
              aria-invalid={errorField === 'fullName'}
              className="w-full bg-transparent text-white placeholder-white/50 text-[14px] font-sans focus:outline-none"
            />
          </div>

          {/* 3. University / Faculty ID */}
          <div
            className="w-full h-[48px] rounded-[10px] px-4 flex items-center gap-3.5 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: fieldBorder('universityId'),
              backdropFilter: 'blur(5px)',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[18px] h-[18px] text-[#FAEEBE]/85 shrink-0"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="6.5"
                width="18"
                height="12.5"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.65"
              />
              <path
                d="M9 6.5V5A1.5 1.5 0 0 1 10.5 3.5h3A1.5 1.5 0 0 1 15 5v1.5"
                stroke="currentColor"
                strokeWidth="1.65"
              />
              <circle cx="8.5" cy="11.8" r="1.45" stroke="currentColor" strokeWidth="1.45" />
              <path
                d="M6.2 15.6c.48-1.05 1.35-1.55 2.3-1.55s1.82.5 2.3 1.55"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <line
                x1="13.5"
                y1="11.3"
                x2="17.5"
                y2="11.3"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <line
                x1="13.5"
                y1="14.6"
                x2="17.5"
                y2="14.6"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
            </svg>
            <input
              type="text"
              inputMode={role === 'Student' ? 'numeric' : 'text'}
              value={universityId}
              onChange={(e) => {
                const raw = e.target.value;
                setUniversityId(role === 'Student' ? raw.replace(/\D/g, '') : raw);
                clearFieldError('universityId');
              }}
              placeholder={activeRoleMeta.idPlaceholder}
              aria-label={activeRoleMeta.idPlaceholder}
              aria-invalid={errorField === 'universityId'}
              className="w-full bg-transparent text-white placeholder-white/50 text-[14px] font-sans focus:outline-none tabular-nums"
            />
          </div>

          {/* 4. University Email */}
          <div
            className="w-full h-[48px] rounded-[10px] px-4 flex items-center gap-3.5 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: fieldBorder('email'),
              backdropFilter: 'blur(5px)',
            }}
          >
            <Mail className="w-[18px] h-[18px] text-[#FAEEBE]/85 shrink-0" strokeWidth={1.65} />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError('email');
              }}
              placeholder="University Email"
              aria-label="University Email"
              aria-invalid={errorField === 'email'}
              className="w-full bg-transparent text-white placeholder-white/50 text-[14px] font-sans focus:outline-none"
            />
          </div>

          {/* 5. Faculty / Department Dropdown */}
          <div ref={facultyDropdownRef} className="w-full">
            <div
              className="w-full rounded-[10px] overflow-hidden transition-all duration-200"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: facultyMenuOpen
                  ? '1px solid rgba(250, 238, 190, 0.48)'
                  : fieldBorder('faculty'),
                backdropFilter: 'blur(6px)',
              }}
            >
              <button
                type="button"
                onClick={() => setFacultyMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={facultyMenuOpen}
                aria-label="Select faculty or department"
                className="w-full h-[48px] px-4 flex items-center justify-between gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FAEEBE]"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <Building2
                    className="w-[18px] h-[18px] text-[#FAEEBE]/85 shrink-0"
                    strokeWidth={1.65}
                  />
                  <span className="text-white text-[14px] font-sans font-medium truncate">
                    {faculty || 'Select Faculty'}
                  </span>
                </span>
                <ChevronDown
                  className="w-[18px] h-[18px] text-[#FAEEBE]/90 shrink-0 transition-transform duration-200"
                  style={{
                    transform: facultyMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                  strokeWidth={1.85}
                />
              </button>

              <div
                className="grid transition-[grid-template-rows] duration-200 ease-out"
                style={{ gridTemplateRows: facultyMenuOpen ? '1fr' : '0fr' }}
              >
                <div className="overflow-hidden">
                  <div
                    role="listbox"
                    aria-label="Faculties"
                    className="border-t border-white/15 divide-y divide-white/10 max-h-[210px] overflow-y-auto"
                  >
                    {FACULTY_OPTIONS.map((fac) => {
                      const isSelected = faculty === fac;
                      return (
                        <button
                          key={fac}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          tabIndex={facultyMenuOpen ? 0 : -1}
                          onClick={() => {
                            setFaculty(fac);
                            clearFieldError('faculty');
                            setFacultyMenuOpen(false);
                          }}
                          className="w-full h-[42px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:bg-white/10"
                          style={{
                            backgroundColor: isSelected
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'transparent',
                          }}
                        >
                          <span
                            className="text-[13.5px] font-sans font-medium truncate"
                            style={{ color: isSelected ? '#FAEEBE' : '#FFFFFF' }}
                          >
                            {fac}
                          </span>
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-[#FAEEBE] shrink-0"
                              strokeWidth={2.2}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6. Password */}
          <div
            className="w-full h-[48px] rounded-[10px] pl-4 pr-1.5 flex items-center gap-3.5 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: fieldBorder('password'),
              backdropFilter: 'blur(5px)',
            }}
          >
            <Lock className="w-[18px] h-[18px] text-[#FAEEBE]/85 shrink-0" strokeWidth={1.65} />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError('password');
              }}
              placeholder="Password"
              aria-label="Password"
              aria-invalid={errorField === 'password'}
              className="w-full bg-transparent text-white placeholder-white/50 text-[14px] font-sans focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/80 hover:text-white transition-colors rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8]"
            >
              {showPassword ? (
                <Eye className="w-[18px] h-[18px]" strokeWidth={1.65} />
              ) : (
                <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.65} />
              )}
            </button>
          </div>

          {/* 7. Confirm Password */}
          <div
            className="w-full h-[48px] rounded-[10px] px-4 flex items-center gap-3.5 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: fieldBorder('confirmPassword'),
              backdropFilter: 'blur(5px)',
            }}
          >
            <Lock className="w-[18px] h-[18px] text-[#FAEEBE]/85 shrink-0" strokeWidth={1.65} />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearFieldError('confirmPassword');
              }}
              placeholder="Confirm Password"
              aria-label="Confirm Password"
              aria-invalid={errorField === 'confirmPassword'}
              className="w-full bg-transparent text-white placeholder-white/50 text-[14px] font-sans focus:outline-none"
            />
          </div>

          {/* Inline Validation Error */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] px-3.5 py-2.5 text-[12.5px] font-sans leading-snug text-[#FFE4E6]"
              style={{
                backgroundColor: 'rgba(220, 38, 38, 0.22)',
                border: '1px solid rgba(252, 165, 165, 0.45)',
              }}
            >
              <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Primary Register CTA */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full h-[48px] rounded-[10px] bg-[#FAEEBE] text-[#1A1B38] font-sans font-semibold text-[15px] shadow-[0_6px_18px_rgba(0,0,0,0.22)] hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Register
            </button>
          </div>
        </form>

        {/* Bottom Switch to Login */}
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onBackToLogin}
            className="min-h-[44px] px-4 inline-flex items-center justify-center text-[13px] font-sans text-white/80 hover:text-white transition-colors cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAEEBE]"
          >
            <span>Already have an account?&nbsp;</span>
            <span className="font-semibold text-[#FAEEBE]">Login</span>
          </button>
        </div>
      </main>
    </div>
  );
}
