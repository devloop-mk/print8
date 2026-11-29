/** Same three page-turn clips as Heyzine flipbooks (flip-ct-sm/md/lg). */
const PAGE_TURN_SRCS = [
  '/catalog/sounds/flip-ct-sm.mp3',
  '/catalog/sounds/flip-ct-md.mp3',
  '/catalog/sounds/flip-ct-lg.mp3',
] as const;

const STORAGE_KEY = 'print8-promo-catalog-flip-sound';

let pool: HTMLAudioElement[] = [];
let poolReady = false;

function prefersReducedFlipbookFx(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function readPromoFlipbookSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  if (prefersReducedFlipbookFx()) return false;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === '0') return false;
    if (stored === '1') return true;
  } catch {
    /* private mode */
  }
  return true;
}

export function writePromoFlipbookSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    /* ignore */
  }
}

function ensurePool(): HTMLAudioElement[] {
  if (pool.length > 0) return pool;
  pool = PAGE_TURN_SRCS.map((src) => {
    const audio = new Audio(src);
    audio.preload = 'auto';
    return audio;
  });
  return pool;
}

/** Warm decode so the first flip does not lag. */
export function warmupPromoFlipbookPageTurnSound(): void {
  if (prefersReducedFlipbookFx()) return;
  const items = ensurePool();
  for (const audio of items) {
    void audio.load();
  }
  poolReady = true;
}

function pickPageTurnClip(): HTMLAudioElement {
  const items = ensurePool();
  const index = Math.floor(Math.random() * items.length);
  return items[index] ?? items[0];
}

export function playPromoFlipbookPageTurnSound(enabled: boolean): void {
  if (!enabled || prefersReducedFlipbookFx()) return;
  if (!poolReady) warmupPromoFlipbookPageTurnSound();
  const audio = pickPageTurnClip();
  try {
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise) {
      void playPromise.catch(() => {
        /* autoplay policy — next user flip may succeed */
      });
    }
  } catch {
    /* ignore */
  }
}

export function promoFlipbookSoundShouldPlayOnState(state: string): boolean {
  return state === 'flipping' || state === 'user_fold';
}