import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  MapPin,
  Maximize2,
  Minimize2,
  RotateCw,
  Search,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export interface CampusMapViewProps {
  onBack?: () => void;
}

type MapCategory = 'All' | 'Academic' | 'Sports & Dining' | 'Landmarks';

interface MapLandmark {
  id: string;
  navLabel: string;
  badge: string;
  ar: string;
  en: string;
  category: Exclude<MapCategory, 'All'>;
}

const MAP_URL = '/assets/aistudio/UEC_Map__3__e4fc2a9e.html';

const MAP_LANDMARKS: MapLandmark[] = [
  { id: 'main', navLabel: 'Main Building', badge: 'HQ', ar: 'المبنى الرئيسي UEC (الإدارة)', en: 'UEC Main Administration Building', category: 'Landmarks' },
  { id: 'library', navLabel: 'Library', badge: 'LIB', ar: 'المكتبة المركزية', en: 'Central Library', category: 'Academic' },
  { id: 'bldg_b', navLabel: 'Building B', badge: 'B', ar: 'مبنى B الأكاديمي', en: 'Building B', category: 'Academic' },
  { id: 'bldg_c', navLabel: 'Building C', badge: 'C', ar: 'مبنى C الأكاديمي', en: 'Building C', category: 'Academic' },
  { id: 'd1_front', navLabel: 'D1 Front', badge: 'D1', ar: 'مبنى D1 (الواجهة الأمامية)', en: 'Building D1 — Front', category: 'Academic' },
  { id: 'd1_back', navLabel: 'D1 Storage', badge: 'D1', ar: 'مبنى D1 (المخازن)', en: 'Building D1 — Storage', category: 'Academic' },
  { id: 'spine', navLabel: 'Spine & Wings', badge: 'SP', ar: 'الممر الشرقي والجناحات', en: 'Eastern Spine & Wings', category: 'Academic' },
  { id: 'bldg_12', navLabel: 'Building 12', badge: '12', ar: 'الهنجر الأزرق (مبنى 12)', en: 'Blue Hangar (Building 12)', category: 'Academic' },
  { id: 'bldg_16', navLabel: 'Building 16', badge: '16', ar: 'مبنى A (مبنى 16)', en: 'Building A (Block 16)', category: 'Academic' },
  { id: 'bldg_17', navLabel: 'Building 17', badge: '17', ar: 'مبنى B الفرعي (مبنى 17)', en: 'Building B Annex (Block 17)', category: 'Academic' },
  { id: 'bldg_24', navLabel: 'Building 24', badge: '24', ar: 'مبنى 24', en: 'Building 24', category: 'Academic' },
  { id: 'cafes', navLabel: 'Cafés', badge: 'CAF', ar: 'منطقة الكافيهات والفود كورت', en: 'Cafes & Food Court', category: 'Sports & Dining' },
  { id: 'courts', navLabel: 'Fields', badge: 'SPT', ar: 'الملاعب الرياضية وملاعب البادل', en: 'Football & Padel Courts', category: 'Sports & Dining' },
  { id: 'park_courts', navLabel: 'Park & Fields', badge: 'PRK', ar: 'الحديقة والمجمع الرياضي', en: 'Park & Sports Complex', category: 'Sports & Dining' },
  { id: 'tables', navLabel: 'Tables', badge: 'PLZ', ar: 'ساحة الترابيزات وجلسات الطلاب', en: 'Student Seating Plaza', category: 'Sports & Dining' },
  { id: 'garden', navLabel: 'Garden', badge: 'GDN', ar: 'الحديقة الوسطى والجنينة', en: 'Central Campus Garden', category: 'Landmarks' },
  { id: 'garage', navLabel: 'Covered Garage', badge: 'PKG', ar: 'الجراج المغطى للسيارات', en: 'Shaded Parking Garage', category: 'Landmarks' },
  { id: 'sign', navLabel: 'Sign', badge: 'UEC', ar: 'لافتة University of East Capital', en: 'UEC Entrance Sign', category: 'Landmarks' },
];

const CAMERA_VIEWS: { label: string; navLabel: string }[] = [
  { label: 'Top', navLabel: 'Top view' },
  { label: 'South', navLabel: 'From South' },
  { label: 'North', navLabel: 'From North' },
  { label: 'East', navLabel: 'From East' },
  { label: 'West', navLabel: 'From West' },
];

const CATEGORIES: MapCategory[] = ['All', 'Academic', 'Sports & Dining', 'Landmarks'];

export function CampusMapView({ onBack }: CampusMapViewProps) {
  const { isDark } = useTheme();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MapCategory>('All');
  const [activeLandmarkId, setActiveLandmarkId] = useState<string>('main');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const clickMapNavButton = useCallback((navLabel: string): boolean => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return false;
      const buttons = Array.from(doc.querySelectorAll<HTMLButtonElement>('#nav button'));
      const target = buttons.find((btn) => btn.textContent?.trim() === navLabel);
      if (target) {
        target.click();
        return true;
      }
      if (navLabel === 'Auto-rotate' || navLabel === 'Stop rotating') {
        const rotateBtn = buttons.find((btn) => {
          const txt = btn.textContent?.trim();
          return txt === 'Auto-rotate' || txt === 'Stop rotating';
        });
        if (rotateBtn) {
          rotateBtn.click();
          return true;
        }
      }
    } catch {
      // Ignore cross-origin or unready iframe access cleanly
    }
    return false;
  }, []);

  const filteredLandmarks = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return MAP_LANDMARKS.filter((item) => {
      const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
      if (!matchesCat) return false;
      if (!normalizedQuery) return true;
      return (
        item.badge.toLowerCase().includes(normalizedQuery) ||
        item.ar.toLowerCase().includes(normalizedQuery) ||
        item.en.toLowerCase().includes(normalizedQuery) ||
        item.navLabel.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [categoryFilter, searchQuery]);

  const handleFocusLandmark = (item: MapLandmark) => {
    setActiveLandmarkId(item.id);
    clickMapNavButton(item.navLabel);
    if (!isFullscreen && typeof window !== 'undefined' && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleAutoRotate = () => {
    const clicked = clickMapNavButton(isAutoRotating ? 'Stop rotating' : 'Auto-rotate');
    if (clicked) {
      setIsAutoRotating((prev) => !prev);
    }
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Standard UEC Life Page Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
              3D Campus Map
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          aria-label="Expand full campus map"
          className="min-w-[40px] min-h-[40px] px-3 rounded-xl flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-semibold transition-opacity hover:opacity-85 active:scale-95 cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-accent)',
          }}
        >
          <Maximize2 className="w-4 h-4" />
          <span>Expand</span>
        </button>
      </div>

      <div className="px-4 space-y-4">
        {/* Framed Interactive 3D Map Card (expands seamlessly to fullscreen without reloading) */}
        <div className="relative w-full h-[52dvh] min-h-[380px] max-h-[470px]">
          <div
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 w-full h-screen h-dvh bg-[#14213d] overflow-hidden'
                : 'relative w-full h-full rounded-[22px] bg-[#14213d] overflow-hidden'
            }
            style={
              isFullscreen
                ? undefined
                : {
                    border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
                    boxShadow: 'var(--shadow-card)',
                  }
            }
          >
            {/* Exit Fullscreen control shown only when expanded */}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Exit fullscreen map"
                className="absolute top-[14px] right-3 z-20 w-9 h-9 rounded-full flex items-center justify-center text-[#FAEEBE] active:scale-95 transition-transform cursor-pointer"
                style={{
                  background: 'rgba(20, 33, 61, 0.92)',
                  border: '1px solid rgba(250, 238, 190, 0.3)',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
                }}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}

            {/* Subtle loading shimmer while the 3D scene initializes */}
            {!isLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#14213d] pointer-events-none">
                <div className="w-8 h-8 rounded-full border-2 border-[#FAEEBE]/25 border-t-[#FAEEBE] animate-spin" />
                <span className="text-[12px] font-sans font-semibold tracking-wide text-[#f7f1e3]/80">
                  Loading 3D Campus Map...
                </span>
              </div>
            )}

            {/* New Interactive Three.js 3D Campus Map */}
            <iframe
              ref={iframeRef}
              src={MAP_URL}
              title="University of East Capital — Interactive 3D Campus Map"
              onLoad={() => setIsLoaded(true)}
              sandbox="allow-scripts allow-same-origin"
              referrerPolicy="no-referrer"
              className="w-full h-full border-0 block bg-[#14213d]"
              allow="fullscreen"
            />
          </div>
        </div>

        {/* Camera Angle & Auto-Rotate Quick Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={handleToggleAutoRotate}
            className="h-[34px] px-3 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            style={
              isAutoRotating
                ? {
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }
                : {
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }
            }
          >
            <RotateCw className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} />
            <span>{isAutoRotating ? 'Stop Rotate' : 'Auto Rotate'}</span>
          </button>

          {CAMERA_VIEWS.map((view) => (
            <button
              key={view.label}
              type="button"
              onClick={() => clickMapNavButton(view.navLabel)}
              className="h-[34px] px-3 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 active:scale-95"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              <Compass className="w-3 h-3 text-[var(--text-accent-muted)]" />
              <span>{view.label}</span>
            </button>
          ))}
        </div>

        {/* Search & Category Filter for the 3D Map Landmarks */}
        <div className="space-y-2.5">
          <div
            className="h-[44px] rounded-[14px] px-3.5 flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Search className="w-4 h-4 text-[var(--text-accent-muted)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Library, Building B/C/D1, Cafes, Courts..."
              aria-label="Search campus landmarks"
              className="flex-1 min-w-0 bg-transparent text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className="h-[34px] px-3.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0"
                  style={
                    active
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
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tappable 3D Landmarks Directory */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-sans font-semibold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
              Campus Landmarks ({filteredLandmarks.length})
            </p>
          </div>

          {filteredLandmarks.length === 0 ? (
            <div
              className="rounded-[16px] p-5 text-center space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <MapPin className="w-5 h-5 mx-auto text-[var(--text-accent-muted)]" />
              <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                No matching landmarks
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLandmarks.map((item) => {
                const isSelected = activeLandmarkId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleFocusLandmark(item)}
                    className="w-full text-left rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                      border: isSelected
                        ? '1.5px solid var(--btn-primary-bg)'
                        : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-sans font-extrabold shrink-0 tabular-nums"
                        style={
                          isSelected
                            ? {
                                backgroundColor: '#f5be35',
                                color: '#141311',
                              }
                            : {
                                backgroundColor: isDark ? '#181A24' : '#1D1E44',
                                color: '#f5be35',
                                border: '1px solid rgba(245, 190, 53, 0.45)',
                              }
                        }
                      >
                        {item.badge}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {item.en}
                        </p>
                        <p className="text-[11.5px] font-sans text-[var(--text-secondary)] truncate">
                          {item.ar}
                        </p>
                      </div>
                    </div>
                    <MapPin className="w-4 h-4 text-[var(--text-accent-muted)] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
