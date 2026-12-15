/**
 * Lightweight, zero-reflow tactile feedback engine for UEC Life.
 * Batches DOM reads before requestAnimationFrame writes, cancels cleanly during
 * touch scrolling, and caches reduced-motion preference so every tap stays 60/120fps.
 */

const INTERACTIVE_SELECTOR = 'button, a[href], [role="button"]';
const RELEASE_ANIMATION_MS = 180;
const RIPPLE_FALLBACK_MS = 460;
const SCROLL_CANCEL_PX = 8;
const MAX_CONCURRENT_RIPPLES = 2;

let initialized = false;
let rippleLayer: HTMLDivElement | null = null;
let reducedMotion = false;
let activeRipples = 0;

function initReducedMotionWatcher(): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = mq.matches;
  const onChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
  };
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
  }
}

function getRippleLayer(): HTMLDivElement {
  if (rippleLayer && rippleLayer.isConnected) {
    return rippleLayer;
  }
  const existing = document.getElementById('uec-ripple-layer') as HTMLDivElement | null;
  if (existing) {
    rippleLayer = existing;
    return existing;
  }
  const layer = document.createElement('div');
  layer.id = 'uec-ripple-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;contain:strict;';
  document.body.appendChild(layer);
  rippleLayer = layer;
  return layer;
}

function isDisabledControl(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return true;
  }
  if (el.dataset.noTactile !== undefined || el.closest('[data-no-tactile]')) {
    return true;
  }
  return false;
}

function parseRgb(colorStr: string): [number, number, number, number] | null {
  const match = colorStr.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i
  );
  if (!match) return null;
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] !== undefined ? Number(match[4]) : 1,
  ];
}

function getRippleColor(computedBg: string): string {
  const isDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark';
  const rgba = parseRgb(computedBg);

  if (rgba && rgba[3] > 0.25) {
    const luminance = (0.299 * rgba[0] + 0.587 * rgba[1] + 0.114 * rgba[2]) / 255;
    if (luminance < 0.48) {
      return 'rgba(255, 248, 226, 0.30)';
    }
    return 'rgba(29, 30, 58, 0.16)';
  }

  return isDarkTheme ? 'rgba(245, 226, 172, 0.22)' : 'rgba(51, 32, 82, 0.14)';
}

function triggerHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore on browsers that disallow or omit vibration
  }
}

function computePressScale(rect: DOMRect): string {
  const maxDim = Math.max(rect.width, rect.height);
  if (maxDim <= 96) return '0.94';
  if (maxDim <= 240) return '0.965';
  return '0.98';
}

function spawnRippleFromMetrics(
  rect: DOMRect,
  borderRadius: string,
  backgroundColor: string,
  clientX: number,
  clientY: number
): void {
  if (reducedMotion || activeRipples >= MAX_CONCURRENT_RIPPLES) return;
  if (rect.width < 4 || rect.height < 4) return;
  if (rect.width > window.innerWidth * 0.95 && rect.height > window.innerHeight * 0.65) {
    return;
  }

  const layer = getRippleLayer();
  const mask = document.createElement('div');
  mask.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;border-radius:${borderRadius || '12px'};overflow:hidden;pointer-events:none;`;

  const wave = document.createElement('span');
  const diameter = Math.max(rect.width, rect.height) * 2.1;
  const relX = clientX - rect.left;
  const relY = clientY - rect.top;

  wave.className = 'uec-ripple-wave';
  wave.style.cssText = `width:${diameter}px;height:${diameter}px;left:${relX - diameter / 2}px;top:${relY - diameter / 2}px;background:${getRippleColor(backgroundColor)};`;

  mask.appendChild(wave);
  layer.appendChild(mask);
  activeRipples += 1;

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    activeRipples = Math.max(0, activeRipples - 1);
    mask.remove();
  };

  wave.addEventListener('animationend', cleanup, { once: true });
  window.setTimeout(cleanup, RIPPLE_FALLBACK_MS);
}

export function initTactileFeedback(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;
  initReducedMotionWatcher();

  document.addEventListener(
    'pointerdown',
    (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      const target = event.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!interactive || isDisabledControl(interactive)) return;

      // Single READ phase before any DOM mutations (prevents layout thrashing)
      const rect = interactive.getBoundingClientRect();
      if (rect.width > window.innerWidth * 0.95 && rect.height > window.innerHeight * 0.65) {
        return;
      }

      const startX = event.clientX;
      const startY = event.clientY;
      const computed = reducedMotion ? null : window.getComputedStyle(interactive);
      const borderRadius = computed?.borderRadius ?? '12px';
      const backgroundColor = computed?.backgroundColor ?? '';
      const pressScale = computePressScale(rect);

      let cancelledByScroll = false;
      let released = false;
      let rafId = 0;

      // Defer visual press + ripple write to the next animation frame
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (cancelledByScroll || released || !interactive.isConnected) return;
        triggerHaptic();
        if (!reducedMotion) {
          interactive.style.setProperty('--uec-press-scale', pressScale);
          interactive.classList.remove('uec-tactile-release');
          interactive.classList.add('uec-tactile-down');
          spawnRippleFromMetrics(rect, borderRadius, backgroundColor, startX, startY);
        }
      });

      const cleanupListeners = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleRelease);
        window.removeEventListener('pointercancel', handleCancel);
        interactive.removeEventListener('pointerleave', handleCancel);
      };

      const handleCancel = () => {
        if (released) return;
        released = true;
        cancelledByScroll = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        interactive.classList.remove('uec-tactile-down', 'uec-tactile-release');
        cleanupListeners();
      };

      const handleMove = (moveEvent: PointerEvent) => {
        const dx = Math.abs(moveEvent.clientX - startX);
        const dy = Math.abs(moveEvent.clientY - startY);
        if (dx > SCROLL_CANCEL_PX || dy > SCROLL_CANCEL_PX) {
          handleCancel();
        }
      };

      const handleRelease = () => {
        if (released) return;
        released = true;
        cleanupListeners();
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          // Fast tap finished within 1 frame: still trigger subtle ripple without sticky delay
          if (!reducedMotion && !cancelledByScroll && interactive.isConnected) {
            triggerHaptic();
            spawnRippleFromMetrics(rect, borderRadius, backgroundColor, startX, startY);
          }
          return;
        }
        interactive.classList.remove('uec-tactile-down');
        if (!reducedMotion && interactive.isConnected) {
          interactive.classList.add('uec-tactile-release');
          window.setTimeout(() => {
            interactive.classList.remove('uec-tactile-release');
          }, RELEASE_ANIMATION_MS);
        }
      };

      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerup', handleRelease, { once: true, passive: true });
      window.addEventListener('pointercancel', handleCancel, { once: true, passive: true });
      interactive.addEventListener('pointerleave', handleCancel, { once: true, passive: true });
    },
    { passive: true, capture: true }
  );
}
