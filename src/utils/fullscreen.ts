/**
 * Safe cross-browser Fullscreen API helpers for SI UTUH PINTAR.
 * Handles standard Fullscreen API + WebKit/Mozilla/MS fallbacks with safe
 * try/catch guards so iOS Safari and restricted iframes never throw errors.
 */

interface VendorDocument extends Document {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
}

interface VendorElement extends HTMLElement {
  webkitRequestFullscreen?: (options?: FullscreenOptions) => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as VendorDocument;
  const el = document.documentElement as VendorElement | null;
  if (!el) return false;

  const hasRequestFn =
    typeof el.requestFullscreen === 'function' ||
    typeof el.webkitRequestFullscreen === 'function' ||
    typeof el.mozRequestFullScreen === 'function' ||
    typeof el.msRequestFullscreen === 'function';

  if (!hasRequestFn) return false;

  if (typeof doc.fullscreenEnabled === 'boolean') return doc.fullscreenEnabled;
  if (typeof doc.webkitFullscreenEnabled === 'boolean') return doc.webkitFullscreenEnabled;
  if (typeof doc.mozFullScreenEnabled === 'boolean') return doc.mozFullScreenEnabled;
  if (typeof doc.msFullscreenEnabled === 'boolean') return doc.msFullscreenEnabled;
  return true;
}

export function isDocumentFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as VendorDocument;
  return Boolean(
    doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement,
  );
}

function dispatchViewportResize(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new Event('resize'));
    window.setTimeout(() => {
      try {
        window.dispatchEvent(new Event('resize'));
      } catch {
        // Ignore
      }
    }, 120);
  } catch {
    // Ignore
  }
}

export async function enterAppFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (isDocumentFullscreen()) {
    dispatchViewportResize();
    return true;
  }

  const el = document.documentElement as VendorElement | null;
  if (!el) return false;

  try {
    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        await el.requestFullscreen();
      }
    } else if (typeof el.webkitRequestFullscreen === 'function') {
      await Promise.resolve(el.webkitRequestFullscreen());
    } else if (typeof el.mozRequestFullScreen === 'function') {
      await Promise.resolve(el.mozRequestFullScreen());
    } else if (typeof el.msRequestFullscreen === 'function') {
      await Promise.resolve(el.msRequestFullscreen());
    } else {
      return false;
    }

    dispatchViewportResize();
    return true;
  } catch {
    // iOS Safari, standalone PWA, or embedded iframe may reject fullscreen silently
    return false;
  }
}

export async function exitAppFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (!isDocumentFullscreen()) return true;

  const doc = document as VendorDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await Promise.resolve(doc.webkitExitFullscreen());
    } else if (typeof doc.mozCancelFullScreen === 'function') {
      await Promise.resolve(doc.mozCancelFullScreen());
    } else if (typeof doc.msExitFullscreen === 'function') {
      await Promise.resolve(doc.msExitFullscreen());
    } else {
      return false;
    }

    dispatchViewportResize();
    return true;
  } catch {
    return false;
  }
}

export async function toggleAppFullscreen(): Promise<boolean> {
  if (isDocumentFullscreen()) {
    await exitAppFullscreen();
    return false;
  }
  return enterAppFullscreen();
}

export function subscribeFullscreenChange(onChange: (isFullscreen: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => {
    onChange(isDocumentFullscreen());
    dispatchViewportResize();
  };
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  document.addEventListener('mozfullscreenchange', handler);
  document.addEventListener('MSFullscreenChange', handler);

  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
    document.removeEventListener('mozfullscreenchange', handler);
    document.removeEventListener('MSFullscreenChange', handler);
  };
}
