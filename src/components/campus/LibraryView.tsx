import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Hash,
  HeartPulse,
  IdCard,
  Laptop,
  Library,
  RotateCcw,
  Search,
  Sparkles,
  Stethoscope,
  TrendingUp,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  LIBRARY_BOOKS,
  LIBRARY_STATS,
  LIBRARY_SUBJECTS,
  LibraryBook,
  LibrarySubjectId,
} from '../../data/libraryCatalogData';
import libraryHeroImg from '../../assets/images/uec_library_hero_1797693955433.jpg';
import libraryFullBg from '../../assets/images/library_full_bg_1797694390217.jpg';
import { sanitizePlainText } from '../../utils/safeValidation';

const SUBJECT_ICON_MAP: Record<LibrarySubjectId, typeof Laptop> = {
  'computer-science': Laptop,
  medicine: Stethoscope,
  'physical-therapy': HeartPulse,
  business: Briefcase,
  economics: TrendingUp,
};

function LibraryAmbientBackdrop({ isDark }: { isDark: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 flex justify-center overflow-hidden"
    >
      <div className="relative w-full max-w-[430px] h-full overflow-hidden uec-gpu-layer">
        <img
          src={libraryFullBg}
          alt=""
          loading="eager"
          fetchPriority="high"
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover object-center ${
            isDark ? 'opacity-100' : 'opacity-[0.82]'
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(10, 14, 42, 0.44) 0%, rgba(10, 14, 42, 0.58) 50%, rgba(10, 14, 42, 0.74) 100%)'
              : 'linear-gradient(180deg, rgba(244, 236, 218, 0.52) 0%, rgba(244, 236, 218, 0.64) 55%, rgba(244, 236, 218, 0.76) 100%)',
          }}
        />
      </div>
    </div>
  );
}

type SearchMode = 'all' | 'title' | 'author' | 'id';
type LibraryScreen =
  | { type: 'home' }
  | { type: 'catalog'; subjectId: LibrarySubjectId | 'all' }
  | { type: 'book'; bookId: string; returnTo: 'home' | 'catalog' | 'loans' }
  | { type: 'loans' };

interface ActiveLoan {
  bookId: string;
  borrowerId: string;
  borrowedAt: string;
  dueDate: string;
  renewed?: boolean;
}

interface LibraryViewProps {
  studentId?: string;
  studentName?: string;
  studentGroup?: string;
  onBack: () => void;
}

function formatDueDate(daysFromNow: number): string {
  const date = new Date(Date.now() + daysFromNow * 86400000);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/* -------------------------------------------------------------------------- */
/* BESPOKE EDITORIAL HARDCOVER BOOK VISUAL                                    */
/* -------------------------------------------------------------------------- */

function BookCoverVisual({
  book,
  size = 'card',
}: {
  book: LibraryBook;
  size?: 'card' | 'list' | 'hero';
}) {
  const isAr = book.language === 'AR';
  const dimClass =
    size === 'hero'
      ? 'w-[144px] h-[202px] rounded-[14px]'
      : size === 'list'
        ? 'w-[58px] h-[80px] rounded-[9px]'
        : 'w-full aspect-[3/4] rounded-[13px]';

  return (
    <div
      className={`relative overflow-hidden select-none shrink-0 flex flex-col justify-between ${dimClass}`}
      style={{
        background: `linear-gradient(148deg, ${book.coverPalette.from} 0%, ${book.coverPalette.via} 55%, ${book.coverPalette.to} 100%)`,
        boxShadow:
          size === 'hero'
            ? '0 14px 28px rgba(10, 14, 42, 0.34), inset 0 1px 0 rgba(255,255,255,0.18)'
            : '0 6px 14px rgba(10, 14, 42, 0.20), inset 0 1px 0 rgba(255,255,255,0.16)',
      }}
    >
      {/* Realistic Left Hardcover Spine Crease */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[10%]"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.34) 0%, rgba(255,255,255,0.12) 65%, transparent 100%)',
        }}
      />

      {/* Top Gold / Accent Hairline Band */}
      <div
        aria-hidden="true"
        className="w-full h-[3px] shrink-0"
        style={{ backgroundColor: book.coverPalette.accent }}
      />

      {/* Cover Typography */}
      <div
        className={`relative z-10 flex-1 flex flex-col justify-between ${
          size === 'hero'
            ? 'p-3.5 pl-4'
            : size === 'list'
              ? 'p-1.5 pl-2'
              : 'p-2.5 pl-3'
        }`}
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className={`font-sans font-extrabold uppercase tracking-[0.06em] truncate ${
              size === 'list' ? 'text-[7px]' : 'text-[8.5px]'
            }`}
            style={{ color: book.coverPalette.accent }}
          >
            {book.subjectLabel}
          </span>
          {size !== 'list' && (
            <span className="text-[8px] font-sans font-bold text-white/70 tabular-nums shrink-0">
              #{book.bookCode}
            </span>
          )}
        </div>

        <p
          className={`font-serif font-bold text-white leading-[1.22] ${
            size === 'hero'
              ? 'text-[14.5px] line-clamp-4'
              : size === 'list'
                ? 'text-[8.5px] line-clamp-3'
                : 'text-[12px] line-clamp-3'
          }`}
        >
          {book.title}
        </p>

        {size !== 'list' ? (
          <div className="pt-1.5 border-t border-white/15">
            <p className="text-[9.5px] font-sans font-medium text-white/75 truncate">
              {book.author}
            </p>
          </div>
        ) : (
          <div
            className="h-[2px] w-5 rounded-full opacity-70"
            style={{ backgroundColor: book.coverPalette.accent }}
          />
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN LIBRARY VIEW                                                          */
/* -------------------------------------------------------------------------- */

export function LibraryView({
  studentId = '26100101',
  onBack,
}: LibraryViewProps) {
  const { isDark } = useTheme();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loansKey = `uec_library_loans_v2_${studentId}`;

  const [screen, setScreen] = useState<LibraryScreen>({ type: 'home' });
  const [searchMode, setSearchMode] = useState<SearchMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [borrowStudentId, setBorrowStudentId] = useState(studentId);
  const [borrowBookCode, setBorrowBookCode] = useState('');
  const [borrowError, setBorrowError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [loans, setLoans] = useState<ActiveLoan[]>(() => {
    try {
      const raw = window.localStorage.getItem(loansKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const validLoans = parsed.filter(
            (item): item is ActiveLoan =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as ActiveLoan).bookId === 'string' &&
              typeof (item as ActiveLoan).borrowerId === 'string' &&
              typeof (item as ActiveLoan).borrowedAt === 'string' &&
              typeof (item as ActiveLoan).dueDate === 'string' &&
              LIBRARY_BOOKS.some((b) => b.id === (item as ActiveLoan).bookId)
          );
          return validLoans.slice(0, 8);
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return [
      {
        bookId: 'bk-7',
        borrowerId: studentId,
        borrowedAt: 'Dec 12, 2026',
        dueDate: 'Dec 26, 2026',
      },
    ];
  });

  useEffect(() => {
    setBorrowStudentId(studentId);
  }, [studentId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setBorrowError(null);
  }, [screen]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const persistLoans = (next: ActiveLoan[]) => {
    setLoans(next);
    try {
      window.localStorage.setItem(loansKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const isBookBorrowed = (bookId: string) =>
    loans.some((l) => l.bookId === bookId);

  const getAvailableCopies = (book: LibraryBook) => {
    const borrowedByUser = isBookBorrowed(book.id) ? 1 : 0;
    return Math.max(
      0,
      book.availableCopies - (borrowedByUser && book.id !== 'bk-7' ? 1 : 0)
    );
  };

  const handleReturnBook = (bookId: string) => {
    persistLoans(loans.filter((l) => l.bookId !== bookId));
    setBorrowError(null);
    setToast('Book returned');
  };

  const handleBorrowWithId = (book: LibraryBook, rawStudentId: string) => {
    const cleanId = rawStudentId.trim();
    if (!/^\d{5,12}$/.test(cleanId)) {
      setBorrowError('Enter a valid Student ID');
      return false;
    }
    if (isBookBorrowed(book.id)) {
      setBorrowError('Already borrowed');
      return false;
    }
    if (loans.length >= 4) {
      setBorrowError('Limit reached (4 books)');
      return false;
    }
    if (getAvailableCopies(book) <= 0) {
      setBorrowError('No copies available');
      return false;
    }

    const nextLoan: ActiveLoan = {
      bookId: book.id,
      borrowerId: cleanId,
      borrowedAt: formatDueDate(0),
      dueDate: formatDueDate(14),
    };
    persistLoans([nextLoan, ...loans]);
    setBorrowError(null);
    setToast(`Borrowed #${book.bookCode} · ID ${cleanId}`);
    return true;
  };

  const handleRenewLoan = (bookId: string) => {
    const next = loans.map((l) =>
      l.bookId === bookId
        ? { ...l, dueDate: formatDueDate(21), renewed: true }
        : l
    );
    persistLoans(next);
    setToast('Loan renewed (+7 days)');
  };

  const matchedBorrowBook = useMemo(() => {
    const code = sanitizePlainText(borrowBookCode, 24).replace(/^#/, '').toLowerCase();
    if (!code) return null;
    return (
      LIBRARY_BOOKS.find(
        (b) =>
          b.bookCode.toLowerCase() === code ||
          b.id.toLowerCase() === code ||
          b.callNumber.toLowerCase() === code
      ) ?? null
    );
  }, [borrowBookCode]);

  const quickPickBooks = useMemo(
    () =>
      LIBRARY_BOOKS.filter(
        (b) => !isBookBorrowed(b.id) && getAvailableCopies(b) > 0
      ).slice(0, 5),
    [loans]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().replace(/^#/, '').toLowerCase();
    if (!q) return [];
    return LIBRARY_BOOKS.filter((book) => {
      if (searchMode === 'title') return book.title.toLowerCase().includes(q);
      if (searchMode === 'author') return book.author.toLowerCase().includes(q);
      if (searchMode === 'id') {
        return (
          book.bookCode.toLowerCase().includes(q) ||
          book.callNumber.toLowerCase().includes(q)
        );
      }
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.subjectLabel.toLowerCase().includes(q) ||
        book.bookCode.toLowerCase().includes(q) ||
        book.callNumber.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, searchMode]);

  const newArrivals = useMemo(
    () => LIBRARY_BOOKS.filter((b) => b.isNewArrival),
    []
  );

  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of LIBRARY_BOOKS) {
      counts[b.subjectId] = (counts[b.subjectId] ?? 0) + 1;
    }
    return counts;
  }, []);

  const topBarStyle = {
    backgroundColor: isDark
      ? 'rgba(11, 16, 48, 0.95)'
      : 'rgba(244, 236, 218, 0.96)',
    borderBottom: isDark
      ? '1px solid rgba(255, 255, 255, 0.12)'
      : '1px solid rgba(30, 27, 75, 0.10)',
    transform: 'translateZ(0)',
    WebkitTransform: 'translateZ(0)',
    backfaceVisibility: 'hidden' as const,
    WebkitBackfaceVisibility: 'hidden' as const,
  };

  const glassCardStyle = {
    backgroundColor: isDark
      ? 'rgba(24, 24, 56, 0.90)'
      : 'rgba(255, 252, 245, 0.92)',
    border: isDark
      ? '1px solid rgba(255, 255, 255, 0.14)'
      : '1px solid rgba(30, 27, 75, 0.11)',
    boxShadow: isDark
      ? '0 8px 22px rgba(5, 8, 28, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
      : '0 6px 18px rgba(29, 30, 58, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.72)',
    transform: 'translateZ(0)',
    WebkitTransform: 'translateZ(0)',
    backfaceVisibility: 'hidden' as const,
    WebkitBackfaceVisibility: 'hidden' as const,
  };

  /* ------------------------------------------------------------------------ */
  /* SUB-PAGE: BOOK DETAIL                                                    */
  /* ------------------------------------------------------------------------ */
  if (screen.type === 'book') {
    const book = LIBRARY_BOOKS.find((b) => b.id === screen.bookId);
    if (book) {
      const borrowed = isBookBorrowed(book.id);
      const activeLoan = loans.find((l) => l.bookId === book.id);
      const copiesLeft = getAvailableCopies(book);

      return (
        <div
          className="relative isolate uec-page-forward min-h-screen min-h-dvh w-full pb-28"
          style={{ color: 'var(--text-primary)' }}
        >
          <LibraryAmbientBackdrop isDark={isDark} />

          <div
            className="sticky top-0 z-20 px-5 pt-4 pb-3 flex items-center justify-between gap-2"
            style={topBarStyle}
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() =>
                  setScreen(
                    screen.returnTo === 'home'
                      ? { type: 'home' }
                      : screen.returnTo === 'loans'
                        ? { type: 'loans' }
                        : { type: 'catalog', subjectId: 'all' }
                  )
                }
                aria-label="Back"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="font-serif font-bold text-[18px] text-[var(--text-primary)] truncate">
                Book Details
              </h1>
            </div>
            <span className="text-[11.5px] font-sans font-extrabold text-[var(--text-accent)] tabular-nums">
              ID #{book.bookCode}
            </span>
          </div>

          <div className="relative z-10 px-5 pt-5 space-y-5 uec-gpu-layer">
            {toast && (
              <div
                className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-sans font-semibold"
                style={{
                  backgroundColor: 'var(--status-bg)',
                  border: '1px solid var(--status-border)',
                  color: 'var(--status-text)',
                }}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast}</span>
              </div>
            )}

            {/* Hardcover Showcase */}
            <div className="flex flex-col items-center text-center space-y-4">
              <BookCoverVisual book={book} size="hero" />

              <div
                className="space-y-1 max-w-[330px]"
                dir={book.language === 'AR' ? 'rtl' : 'ltr'}
              >
                <p className="text-[11px] font-sans font-bold uppercase tracking-[0.07em] text-[var(--text-accent)]">
                  {book.subjectLabel} · {book.edition} · {book.year}
                </p>
                <h2 className="font-serif font-bold text-[21px] text-[var(--text-primary)] leading-snug">
                  {book.title}
                </h2>
                <p className="text-[13px] font-sans font-medium text-[var(--text-secondary)]">
                  {book.author}
                </p>
              </div>
            </div>

            {/* Clean Hairline Metadata Table */}
            <section
              className="rounded-[20px] p-4 grid grid-cols-2 gap-y-3.5 gap-x-4 text-[12.5px] font-sans"
              style={glassCardStyle}
            >
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Book ID
                </p>
                <p className="font-bold text-[var(--text-accent)] mt-0.5 tabular-nums">
                  #{book.bookCode}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Availability
                </p>
                <p
                  className="font-bold mt-0.5 tabular-nums"
                  style={{
                    color: copiesLeft > 0 ? 'var(--status-text)' : '#D97706',
                  }}
                >
                  {copiesLeft > 0
                    ? `${copiesLeft} of ${book.totalCopies} Available`
                    : 'Checked Out'}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Call Number
                </p>
                <p className="font-bold text-[var(--text-primary)] mt-0.5 tabular-nums">
                  {book.callNumber}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Shelf
                </p>
                <p className="font-bold text-[var(--text-primary)] mt-0.5">
                  {book.shelfLocation}
                </p>
              </div>
            </section>

            {activeLoan ? (
              <div className="space-y-3">
                <div
                  className="rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 text-[12.5px] font-sans"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                    color: 'var(--status-text)',
                  }}
                >
                  <span className="font-bold tabular-nums">
                    ID {activeLoan.borrowerId}
                  </span>
                  <span className="font-semibold tabular-nums">
                    Due {activeLoan.dueDate}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleReturnBook(book.id)}
                  className="w-full min-h-[50px] rounded-[15px] inline-flex items-center justify-center gap-2 text-[14px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.99]"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1.5px solid var(--border-tan)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Return Book</span>
                </button>
              </div>
            ) : (
              <section
                className="rounded-[20px] p-4 space-y-3"
                style={glassCardStyle}
              >
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    Student ID
                  </span>
                  <div
                    className="flex items-center gap-2.5 px-3.5 min-h-[46px] rounded-[13px]"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <IdCard className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={borrowStudentId}
                      onChange={(e) => {
                        setBorrowStudentId(e.target.value);
                        setBorrowError(null);
                      }}
                      placeholder="Enter Student ID"
                      className="flex-1 bg-transparent text-[14px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                    />
                  </div>
                </label>

                {borrowError && (
                  <p className="text-[12px] font-sans font-semibold text-red-500">
                    {borrowError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => handleBorrowWithId(book, borrowStudentId)}
                  className="w-full min-h-[50px] rounded-[14px] inline-flex items-center justify-center gap-2 text-[14px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.99]"
                  style={{
                    background:
                      'linear-gradient(135deg, #2C216B 0%, #4330A3 100%)',
                    color: '#FFFFFF',
                  }}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Borrow Book</span>
                </button>
              </section>
            )}
          </div>
        </div>
      );
    }
  }

  /* ------------------------------------------------------------------------ */
  /* SUB-PAGE: CATALOG / SUBJECT FILTER                                       */
  /* ------------------------------------------------------------------------ */
  if (screen.type === 'catalog') {
    const activeSubject = LIBRARY_SUBJECTS.find((s) => s.id === screen.subjectId);
    const catalogBooks =
      screen.subjectId === 'all'
        ? LIBRARY_BOOKS
        : LIBRARY_BOOKS.filter((b) => b.subjectId === screen.subjectId);

    return (
      <div
        className="relative isolate uec-page-forward min-h-screen min-h-dvh w-full pb-28"
        style={{ color: 'var(--text-primary)' }}
      >
        <LibraryAmbientBackdrop isDark={isDark} />

        <div
          className="sticky top-0 z-20 px-5 pt-4 pb-3 flex items-center justify-between gap-2"
          style={topBarStyle}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setScreen({ type: 'home' })}
              aria-label="Back to Library"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-serif font-bold text-[19px] text-[var(--text-primary)] truncate">
              {activeSubject ? activeSubject.name : 'All Books'}
            </h1>
          </div>
          <span className="text-[11.5px] font-sans font-bold text-[var(--text-secondary)] tabular-nums shrink-0">
            {catalogBooks.length} Titles
          </span>
        </div>

        {/* Subject Filter Pills */}
        <div className="relative z-10 px-5 pt-3 pb-1 flex items-center gap-2 overflow-x-auto no-scrollbar uec-gpu-layer">
          <button
            type="button"
            onClick={() => setScreen({ type: 'catalog', subjectId: 'all' })}
            className="min-h-[36px] px-3.5 rounded-full text-[12px] font-sans font-bold shrink-0 cursor-pointer"
            style={
              screen.subjectId === 'all'
                ? {
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                  }
                : {
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                  }
            }
          >
            All
          </button>
          {LIBRARY_SUBJECTS.map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setScreen({ type: 'catalog', subjectId: subj.id })}
              className="min-h-[36px] px-3.5 rounded-full text-[12px] font-sans font-bold shrink-0 cursor-pointer"
              style={
                screen.subjectId === subj.id
                  ? {
                      backgroundColor: 'var(--pill-active-bg)',
                      color: 'var(--pill-active-text)',
                    }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {subj.name}
            </button>
          ))}
        </div>

        <div className="relative z-10 px-5 pt-3 uec-gpu-layer">
          <div
            className="rounded-[20px] overflow-hidden"
            style={glassCardStyle}
          >
            {catalogBooks.map((book, idx) => {
              const copiesLeft = getAvailableCopies(book);
              const isLast = idx === catalogBooks.length - 1;
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() =>
                    setScreen({
                      type: 'book',
                      bookId: book.id,
                      returnTo: 'catalog',
                    })
                  }
                  className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left transition-opacity active:opacity-80 cursor-pointer"
                  style={
                    !isLast
                      ? { borderBottom: '1px solid var(--border-color)' }
                      : undefined
                  }
                >
                  <BookCoverVisual book={book} size="list" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                      {book.title}
                    </p>
                    <p className="text-[11.5px] font-sans text-[var(--text-secondary)] truncate">
                      {book.author}
                    </p>
                    <p className="text-[11px] font-sans font-semibold tabular-nums flex items-center gap-2">
                      <span className="text-[var(--text-accent)]">
                        #{book.bookCode}
                      </span>
                      <span
                        style={{
                          color:
                            copiesLeft > 0 ? 'var(--status-text)' : '#D97706',
                        }}
                      >
                        · {copiesLeft > 0 ? `${copiesLeft} Available` : 'Out'}
                      </span>
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* SUB-PAGE: BORROW BOOK BY ID                                              */
  /* ------------------------------------------------------------------------ */
  if (screen.type === 'loans') {
    const handleFormSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!matchedBorrowBook) {
        setBorrowError('Book ID not found (e.g. 101 – 113)');
        return;
      }
      const ok = handleBorrowWithId(matchedBorrowBook, borrowStudentId);
      if (ok) {
        setBorrowBookCode('');
      }
    };

    return (
      <div
        className="relative isolate uec-page-forward min-h-screen min-h-dvh w-full pb-28"
        style={{ color: 'var(--text-primary)' }}
      >
        <LibraryAmbientBackdrop isDark={isDark} />

        <div
          className="sticky top-0 z-20 px-5 pt-4 pb-3 flex items-center justify-between gap-2"
          style={topBarStyle}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setScreen({ type: 'home' })}
              aria-label="Back to Library"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-serif font-bold text-[19px] text-[var(--text-primary)] truncate">
              Borrow Book
            </h1>
          </div>
          <span className="text-[11.5px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
            {loans.length} / 4
          </span>
        </div>

        <div className="relative z-10 px-5 pt-4 space-y-5 uec-gpu-layer">
          {toast && (
            <div
              className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-sans font-semibold"
              style={{
                backgroundColor: 'var(--status-bg)',
                border: '1px solid var(--status-border)',
                color: 'var(--status-text)',
              }}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {/* Borrow by Student ID + Book ID Card */}
          <form
            onSubmit={handleFormSubmit}
            className="rounded-[22px] p-4 space-y-3.5"
            style={glassCardStyle}
          >
            <div className="grid grid-cols-1 gap-3">
              {/* Student ID */}
              <label className="block space-y-1.5">
                <span className="text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Student ID
                </span>
                <div
                  className="flex items-center gap-2.5 px-3.5 min-h-[46px] rounded-[13px]"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <IdCard className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={borrowStudentId}
                    onChange={(e) => {
                      setBorrowStudentId(e.target.value);
                      setBorrowError(null);
                    }}
                    placeholder="26100101"
                    className="flex-1 bg-transparent text-[14px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                  />
                </div>
              </label>

              {/* Book ID */}
              <label className="block space-y-1.5">
                <span className="text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Book ID
                </span>
                <div
                  className="flex items-center gap-2.5 px-3.5 min-h-[46px] rounded-[13px]"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <Hash className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <input
                    type="text"
                    value={borrowBookCode}
                    onChange={(e) => {
                      setBorrowBookCode(e.target.value);
                      setBorrowError(null);
                    }}
                    placeholder="101 – 113"
                    className="flex-1 bg-transparent text-[14px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                  />
                  {borrowBookCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setBorrowBookCode('');
                        setBorrowError(null);
                      }}
                      aria-label="Clear Book ID"
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </label>
            </div>

            {/* Live Book Preview when Book ID matches */}
            {matchedBorrowBook ? (
              <div
                className="rounded-[14px] p-2.5 flex items-center gap-3"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-tan)',
                }}
              >
                <BookCoverVisual book={matchedBorrowBook} size="list" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] line-clamp-1">
                    {matchedBorrowBook.title}
                  </p>
                  <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
                    {matchedBorrowBook.author}
                  </p>
                  <p className="text-[10.5px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                    #{matchedBorrowBook.bookCode} · {matchedBorrowBook.shelfLocation}
                  </p>
                </div>
              </div>
            ) : (
              /* Quick-Pick Available Book IDs */
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                {quickPickBooks.map((bk) => (
                  <button
                    key={bk.id}
                    type="button"
                    onClick={() => {
                      setBorrowBookCode(bk.bookCode);
                      setBorrowError(null);
                    }}
                    className="min-h-[30px] px-2.5 rounded-[9px] text-[11px] font-sans font-bold tabular-nums shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    #{bk.bookCode}
                  </button>
                ))}
              </div>
            )}

            {borrowError && (
              <p className="text-[12px] font-sans font-semibold text-red-500">
                {borrowError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-[14px] inline-flex items-center justify-center gap-2 text-[14px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.99]"
              style={{
                background: 'linear-gradient(135deg, #2C216B 0%, #4330A3 100%)',
                color: '#FFFFFF',
              }}
            >
              <BookOpen className="w-4 h-4" />
              <span>Borrow Book</span>
            </button>
          </form>

          {/* Active Borrowed Books */}
          <section className="space-y-3">
            <h2 className="text-[12px] font-sans font-bold uppercase tracking-[0.07em] text-[var(--text-accent-muted)] px-0.5">
              Active Loans ({loans.length})
            </h2>

            {loans.length === 0 ? (
              <div
                className="rounded-[20px] p-7 text-center space-y-2.5"
                style={glassCardStyle}
              >
                <BookOpen className="w-7 h-7 mx-auto text-[var(--text-secondary)]" />
                <p className="font-serif font-bold text-[16px] text-[var(--text-primary)]">
                  No Active Loans
                </p>
              </div>
            ) : (
              loans.map((loan) => {
                const book = LIBRARY_BOOKS.find((b) => b.id === loan.bookId);
                if (!book) return null;
                return (
                  <div
                    key={loan.bookId}
                    className="rounded-[20px] p-4 space-y-3"
                    style={glassCardStyle}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setScreen({
                          type: 'book',
                          bookId: book.id,
                          returnTo: 'loans',
                        })
                      }
                      className="w-full flex items-center gap-3.5 text-left cursor-pointer"
                    >
                      <BookCoverVisual book={book} size="list" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                          {book.title}
                        </h3>
                        <p className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
                          Book #{book.bookCode} · ID {loan.borrowerId}
                        </p>
                        <p className="text-[11px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                          Due {loan.dueDate}
                        </p>
                      </div>
                    </button>

                    <div
                      className="pt-2.5 flex items-center gap-2"
                      style={{ borderTop: '1px solid var(--border-color)' }}
                    >
                      <button
                        type="button"
                        disabled={loan.renewed}
                        onClick={() => handleRenewLoan(book.id)}
                        className="flex-1 min-h-[40px] rounded-[11px] text-[12px] font-sans font-bold cursor-pointer disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {loan.renewed ? 'Renewed' : 'Renew +7d'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReturnBook(book.id)}
                        className="flex-1 min-h-[40px] rounded-[11px] text-[12px] font-sans font-bold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        Return
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* MAIN LIBRARY HOME SCREEN                                                 */
  /* ------------------------------------------------------------------------ */
  return (
    <div
      className="relative isolate min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{ color: 'var(--text-primary)' }}
    >
      <LibraryAmbientBackdrop isDark={isDark} />

      {/* Compact Sticky Top Bar */}
      <div
        className="sticky top-0 z-20 px-5 pt-4 pb-3 flex items-center justify-between gap-2"
        style={topBarStyle}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
            UEC Library
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setScreen({ type: 'loans' })}
          className="min-h-[36px] px-3 rounded-full inline-flex items-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer shrink-0 tabular-nums"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--text-accent)]" />
          <span>Borrowed ({loans.length})</span>
        </button>
      </div>

      <div className="relative z-10 px-5 pt-4 space-y-6 uec-gpu-layer">
        {/* 1. ROYAL VIOLET & GOLD OPAC HERO WITH ARCHITECTURAL LIBRARY PHOTO */}
        <section
          aria-label="Library Search"
          className="relative rounded-[24px] overflow-hidden text-white uec-gpu-layer"
          style={{
            backgroundColor: '#191445',
            border: '1px solid rgba(245, 196, 81, 0.32)',
            boxShadow: '0 14px 32px rgba(14, 12, 48, 0.30)',
          }}
        >
          {/* Full-Bleed Grand Library Hall Photography */}
          <img
            src={libraryHeroImg}
            alt=""
            aria-hidden="true"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
          {/* Rich Editorial Contrast Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(128deg, rgba(20, 16, 62, 0.91) 0%, rgba(42, 28, 102, 0.76) 54%, rgba(18, 15, 52, 0.64) 100%)',
            }}
          />

          <div className="relative z-10 p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="w-5 h-[2px] rounded-full"
                  style={{ backgroundColor: '#F5C451' }}
                />
                <span
                  className="text-[10px] font-sans font-extrabold uppercase tracking-[0.12em]"
                  style={{ color: '#F5C451' }}
                >
                  Online Library Catalog · OPAC
                </span>
              </div>
              <h2 className="font-serif font-extrabold text-[26px] leading-[1.15] text-white">
                Discover, Explore{' '}
                <span style={{ color: '#F5C451' }}>&amp; Learn</span>
              </h2>
            </div>

            {/* Integrated Search Console */}
            <div
              className="rounded-[16px] p-2 space-y-2"
              style={{
                backgroundColor: isDark
                  ? 'rgba(12, 14, 42, 0.78)'
                  : 'rgba(255, 255, 255, 0.96)',
                boxShadow: '0 6px 18px rgba(12, 10, 42, 0.22)',
              }}
            >
              {/* Search Mode Tabs */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'all', label: 'Catalog' },
                    { id: 'title', label: 'Title' },
                    { id: 'author', label: 'Author' },
                    { id: 'id', label: 'Book ID' },
                  ] as const
                ).map((tab) => {
                  const active = searchMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSearchMode(tab.id)}
                      className="min-h-[32px] rounded-[9px] text-[11px] font-sans font-bold transition-colors cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: isDark ? '#4330A3' : '#2E237A',
                              color: '#FFFFFF',
                            }
                          : {
                              color: isDark ? '#CBD5E1' : '#475569',
                            }
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Search Input */}
              <div className="flex items-center gap-2 px-2">
                <Search
                  className="w-4 h-4 shrink-0"
                  style={{ color: isDark ? '#94A3B8' : '#64748B' }}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    searchMode === 'id'
                      ? 'Search by Book ID (101 – 113)...'
                      : 'Search by keyword...'
                  }
                  className="flex-1 min-h-[38px] bg-transparent text-[13px] font-sans focus:outline-none"
                  style={{
                    color: isDark ? '#F8FAFC' : '#1E1B4B',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ color: isDark ? '#94A3B8' : '#64748B' }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4 OPAC Stats Strip */}
          <div
            className="relative z-10 grid grid-cols-4 py-3 px-2 text-center tabular-nums"
            style={{
              backgroundColor: 'rgba(13, 12, 42, 0.56)',
              borderTop: '1px solid rgba(255, 255, 255, 0.10)',
            }}
          >
            {LIBRARY_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                style={
                  idx > 0
                    ? { borderLeft: '1px solid rgba(255, 255, 255, 0.12)' }
                    : undefined
                }
              >
                <p
                  className="font-serif font-extrabold text-[15px] leading-none"
                  style={{ color: '#F5C451' }}
                >
                  {stat.value}
                </p>
                <p className="text-[9.5px] font-sans font-bold uppercase tracking-[0.05em] text-white/75 mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live Search Results (when typing) */}
        {searchQuery.trim().length > 0 && (
          <section aria-label="Search Results" className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[12px] font-sans font-bold uppercase tracking-[0.07em] text-[var(--text-accent-muted)]">
                Results ({searchResults.length})
              </h2>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[11.5px] font-sans font-bold text-[var(--text-accent)] cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div
              className="rounded-[20px] overflow-hidden"
              style={glassCardStyle}
            >
              {searchResults.length === 0 ? (
                <div className="p-6 text-center text-[13px] font-sans text-[var(--text-secondary)]">
                  No matching books found
                </div>
              ) : (
                searchResults.map((book, idx) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() =>
                      setScreen({
                        type: 'book',
                        bookId: book.id,
                        returnTo: 'home',
                      })
                    }
                    className="w-full px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
                    style={
                      idx < searchResults.length - 1
                        ? { borderBottom: '1px solid var(--border-color)' }
                        : undefined
                    }
                  >
                    <BookCoverVisual book={book} size="list" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] line-clamp-1">
                        {book.title}
                      </p>
                      <p className="text-[11.5px] font-sans text-[var(--text-secondary)] truncate mt-0.5 tabular-nums">
                        #{book.bookCode} · {book.author}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </section>
        )}

        {/* 2. NEW ARRIVALS CAROUSEL */}
        <section aria-label="New Arrivals" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="font-serif font-extrabold text-[19px] text-[var(--text-primary)] leading-tight flex items-center gap-1.5">
              <Sparkles
                className="w-4 h-4 shrink-0"
                style={{ color: isDark ? '#F5C451' : '#C58B17' }}
              />
              <span>
                New{' '}
                <span style={{ color: isDark ? '#F5C451' : '#C58B17' }}>
                  Arrivals
                </span>
              </span>
            </h2>

            <button
              type="button"
              onClick={() => setScreen({ type: 'catalog', subjectId: 'all' })}
              className="min-h-[34px] px-3 rounded-[10px] inline-flex items-center gap-1 text-[11.5px] font-sans font-bold cursor-pointer transition-opacity active:opacity-80"
              style={{
                backgroundColor: isDark ? '#F5C451' : '#D4A017',
                color: '#161433',
              }}
            >
              <span>Browse All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 snap-x snap-mandatory no-scrollbar uec-gpu-layer">
            {newArrivals.map((book) => {
              const copiesLeft = getAvailableCopies(book);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() =>
                    setScreen({
                      type: 'book',
                      bookId: book.id,
                      returnTo: 'home',
                    })
                  }
                  className="w-[144px] shrink-0 snap-start rounded-[18px] p-2.5 text-left space-y-2.5 cursor-pointer"
                  style={glassCardStyle}
                >
                  <BookCoverVisual book={book} size="card" />

                  <div className="space-y-0.5 px-0.5">
                    <p
                      className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] leading-snug line-clamp-2 min-h-[34px]"
                      dir={book.language === 'AR' ? 'rtl' : 'ltr'}
                    >
                      {book.title}
                    </p>
                    <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                      {book.author}
                    </p>
                    <p
                      className="text-[10px] font-sans font-bold pt-0.5 tabular-nums"
                      style={{
                        color:
                          copiesLeft > 0 ? 'var(--status-text)' : '#D97706',
                      }}
                    >
                      #{book.bookCode} ·{' '}
                      {copiesLeft > 0 ? 'Available' : 'Checked Out'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. BROWSE BY SUBJECT (Balanced 2x3 Grid with Transparent Faculty Icons) */}
        <section aria-label="Browse by Subject" className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-serif font-extrabold text-[19px] text-[var(--text-primary)] leading-tight">
              Browse by Subject
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {LIBRARY_SUBJECTS.map((subj) => {
              const accent = isDark ? subj.accentDark : subj.accentLight;
              const softBg = isDark ? subj.softBgDark : subj.softBgLight;
              const count = subjectCounts[subj.id] ?? 0;
              const SubjectIcon = SUBJECT_ICON_MAP[subj.id];

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() =>
                    setScreen({ type: 'catalog', subjectId: subj.id })
                  }
                  className="relative overflow-hidden min-h-[94px] rounded-[18px] p-3.5 text-left flex flex-col justify-between cursor-pointer"
                  style={glassCardStyle}
                >
                  {/* Transparent Faculty Illustration Watermark */}
                  <SubjectIcon
                    aria-hidden="true"
                    strokeWidth={1.35}
                    className="pointer-events-none select-none absolute -right-2 -bottom-2 w-[62px] h-[62px] -rotate-6"
                    style={{
                      color: accent,
                      opacity: isDark ? 0.16 : 0.13,
                    }}
                  />

                  <span
                    className="w-8 h-8 rounded-[10px] inline-flex items-center justify-center"
                    style={{ backgroundColor: softBg, color: accent }}
                  >
                    <SubjectIcon className="w-[17px] h-[17px]" strokeWidth={2} />
                  </span>

                  <div className="relative z-10 mt-2">
                    <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-tight">
                      {subj.name}
                    </p>
                    <p className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums mt-0.5">
                      {count} Books
                    </p>
                  </div>
                </button>
              );
            })}

            {/* 6th Symmetrical Tile: All Books */}
            <button
              type="button"
              onClick={() => setScreen({ type: 'catalog', subjectId: 'all' })}
              className="relative overflow-hidden min-h-[94px] rounded-[18px] p-3.5 text-left flex flex-col justify-between cursor-pointer uec-gpu-layer"
              style={{
                background:
                  'linear-gradient(145deg, #1E1954 0%, #342475 100%)',
                border: '1px solid rgba(245, 196, 81, 0.28)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Library
                aria-hidden="true"
                strokeWidth={1.35}
                className="pointer-events-none select-none absolute -right-2 -bottom-2 w-[62px] h-[62px] -rotate-6 text-[#F5C451] opacity-[0.15]"
              />
              <span
                className="w-8 h-8 rounded-[10px] inline-flex items-center justify-center"
                style={{
                  backgroundColor: 'rgba(245, 196, 81, 0.16)',
                  color: '#F5C451',
                }}
              >
                <Library className="w-[17px] h-[17px]" strokeWidth={2} />
              </span>
              <div className="relative z-10 mt-2">
                <p className="text-[13.5px] font-sans font-bold text-white leading-tight">
                  All Catalog
                </p>
                <p className="text-[11px] font-sans font-semibold text-[#F5C451] tabular-nums mt-0.5">
                  {LIBRARY_BOOKS.length} Books
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* 4. SINGLE LIBRARY SERVICE: BORROW BOOK BY ID */}
        <section aria-label="Borrow Book" className="space-y-3">
          <button
            type="button"
            onClick={() => setScreen({ type: 'loans' })}
            className="w-full rounded-[20px] p-4 flex items-center justify-between gap-3 text-left cursor-pointer uec-gpu-layer"
            style={{
              background: isDark
                ? 'linear-gradient(145deg, rgba(46, 35, 122, 0.72) 0%, rgba(28, 22, 78, 0.92) 100%)'
                : 'linear-gradient(145deg, #1E1954 0%, #342475 100%)',
              border: '1px solid rgba(245, 196, 81, 0.34)',
              boxShadow: '0 10px 24px rgba(18, 16, 58, 0.20)',
            }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                className="w-11 h-11 rounded-[13px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'rgba(245, 196, 81, 0.16)',
                  color: '#F5C451',
                }}
              >
                <BookOpen className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[15.5px] font-sans font-extrabold text-white leading-tight">
                  Borrow Book
                </p>
                <p className="text-[11.5px] font-sans font-semibold text-white/75 tabular-nums mt-0.5">
                  ID {studentId} · {loans.length} / 4 Active
                </p>
              </div>
            </div>

            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.10)',
                color: '#F5C451',
              }}
            >
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </section>
      </div>
    </div>
  );
}
