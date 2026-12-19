import uecDomeClean from '../assets/images/uec_dome_clean_1794724375967.jpg';
import libraryHeroImg from '../assets/images/uec_library_hero_1797693955433.jpg';
import libraryFullBg from '../assets/images/library_full_bg_1797694390217.jpg';
import chocBiscuitsImg from '../assets/images/choc_biscuits_1794862332086.jpg';
import plainBiscuitsImg from '../assets/images/plain_biscuits_1794862333033.jpg';
import chipsyPacksImg from '../assets/images/chipsy_packs_1794862332432.jpg';
import savoryCrepeImg from '../assets/images/savory_crepe_1794862333220.jpg';
import cheeseSandwichImg from '../assets/images/cheese_sandwich_1794862333634.jpg';
import frenchFriesImg from '../assets/images/french_fries_1794862334360.jpg';
import icedLatteImg from '../assets/images/iced_latte_1794862334543.jpg';
import icedMochaImg from '../assets/images/iced_mocha_1794862334171.jpg';
import icedMatchaImg from '../assets/images/iced_matcha_1794862335477.jpg';
import twistSodaImg from '../assets/images/twist_soda_1794862334562.jpg';
import redbullCanImg from '../assets/images/redbull_can_1794862335103.jpg';
import assortedJuiceImg from '../assets/images/assorted_juice_1794862335863.jpg';
import mineralWaterImg from '../assets/images/mineral_water_1794862335819.jpg';

// Above-the-fold images visible on Splash, Login, and Student Home
const CRITICAL_IMAGES = [
  '/assets/aistudio/uec_logo_official_d32b3238.png',
  uecDomeClean,
  '/assets/aistudio/hero-2_2b4723cb.webp',
  '/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png',
  '/assets/images/campus_concert.jpg',
];

// All sub-view images (Library, Courses/TA headers, Campus Life, Cafeteria) — compressed & decoded immediately after critical images
const SECONDARY_IMAGES = [
  libraryFullBg,
  libraryHeroImg,
  '/assets/aistudio/1796052416120_f832bb34.jpg',
  '/assets/aistudio/1796060283708_c8c55c50.jpg',
  '/assets/aistudio/1796060336715_3c5fb35b.jpg',
  '/assets/aistudio/1796060547340_0e557417.jpg',
  '/assets/aistudio/1796060597527_b61410fe.jpg',
  '/assets/aistudio/IMG_20261117_114423_3fa6e5da.jpg',
  '/assets/aistudio/IMG-20261117-WA0055_df7f5822.jpg',
  chocBiscuitsImg,
  plainBiscuitsImg,
  chipsyPacksImg,
  savoryCrepeImg,
  cheeseSandwichImg,
  frenchFriesImg,
  icedLatteImg,
  icedMochaImg,
  icedMatchaImg,
  twistSodaImg,
  redbullCanImg,
  assortedJuiceImg,
  mineralWaterImg,
];

const retainedImages = new Map<string, HTMLImageElement>();
let criticalPromise: Promise<void> | null = null;
let secondaryStarted = false;

function warmImage(src: string, priority: 'high' | 'auto'): Promise<void> {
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
      if (typeof img.decode === 'function') {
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

  // Respect explicit Data Saver mode on restricted mobile networks
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData) {
    return;
  }

  // Warm all sub-view images rapidly in parallel batches of 6 with GPU pre-decode
  let idx = 0;
  const pump = () => {
    if (idx >= SECONDARY_IMAGES.length) return;
    const batch = SECONDARY_IMAGES.slice(idx, idx + 6);
    idx += 6;
    void Promise.all(batch.map((src) => warmImage(src, 'auto'))).then(() => {
      if (idx < SECONDARY_IMAGES.length) {
        pump();
      }
    });
  };
  pump();
}

export function preloadAllAppImages(): Promise<void> {
  return preloadCriticalImages();
}
