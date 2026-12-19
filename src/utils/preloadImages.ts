import uecDomeClean from '../assets/images/uec_dome_clean_1794724375967.jpg';
import libraryHeroImg from '../assets/images/uec_library_hero_1797693955433.jpg';
import libraryFullBg from '../assets/images/library_full_bg_1797694390217.jpg';

// Only the two images actually visible on Splash & Login
const CRITICAL_IMAGES = [
  '/assets/aistudio/uec_logo_official_d32b3238.png',
  uecDomeClean,
];

// Secondary hero & gallery images warmed lazily during browser idle time
const SECONDARY_IMAGES = [
  '/assets/aistudio/hero-2_2b4723cb.webp',
  '/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png',
  libraryHeroImg,
  libraryFullBg,
  '/assets/images/campus_concert.jpg',
  '/assets/aistudio/1796052416120_f832bb34.jpg',
  '/assets/aistudio/1796060283708_c8c55c50.jpg',
  '/assets/aistudio/1796060336715_3c5fb35b.jpg',
  '/assets/aistudio/1796060547340_0e557417.jpg',
  '/assets/aistudio/1796060597527_b61410fe.jpg',
  '/assets/aistudio/IMG_20261117_114423_3fa6e5da.jpg',
  '/assets/aistudio/IMG-20261117-WA0055_df7f5822.jpg',
];

const retainedImages = new Map<string, HTMLImageElement>();
let criticalPromise: Promise<void> | null = null;
let secondaryStarted = false;

function warmImage(src: string, priority: 'high' | 'low'): Promise<void> {
  if (retainedImages.has(src)) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const img = new Image();
    img.decoding = 'async';
    img.setAttribute('fetchpriority', priority);

    const finalize = () => {
      if (settled) return;
      if (priority === 'high' && typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(done);
      } else {
        done();
      }
    };

    img.onload = finalize;
    img.onerror = done;
    img.src = src;
    retainedImages.set(src, img);

    if (img.complete && img.naturalWidth > 0) {
      finalize();
    }
  });
}

export function preloadCriticalImages(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (criticalPromise) return criticalPromise;

  criticalPromise = Promise.all(
    CRITICAL_IMAGES.map((src) => warmImage(src, 'high'))
  ).then(() => undefined);

  return criticalPromise;
}

export function preloadSecondaryImages(): void {
  if (typeof window === 'undefined' || secondaryStarted) return;
  secondaryStarted = true;

  // Respect mobile Data Saver / slow connections so we never choke low-end networks
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData || nav.connection?.effectiveType === '2g') {
    return;
  }

  // Stagger secondary image warmup gently so main thread & bandwidth stay responsive
  let idx = 0;
  const pump = () => {
    if (idx >= SECONDARY_IMAGES.length) return;
    const batch = SECONDARY_IMAGES.slice(idx, idx + 2);
    idx += 2;
    void Promise.all(batch.map((src) => warmImage(src, 'low'))).then(() => {
      if (idx < SECONDARY_IMAGES.length) {
        window.setTimeout(pump, 180);
      }
    });
  };
  pump();
}

export function preloadAllAppImages(): Promise<void> {
  return preloadCriticalImages();
}
