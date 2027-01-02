/**
 * Light / dark theme preference.
 *
 * Stored in localStorage and applied as the `dark` class on <html>
 * (Tailwind darkMode: ["class"]). Printing is always forced to the light paper
 * palette by the @media print token reset in src/index.css.
 */
import { browserStorage } from "./browser-storage";

export const THEME_STORAGE_KEY = "ettms.theme.v1";
export const DARK_CLASS = "dark";
export const THEME = { LIGHT: "light", DARK: "dark" };

/** Only "light" and "dark" are valid; anything else is treated as unset. */
export function normalizeTheme(value) {
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
  return text === THEME.LIGHT || text === THEME.DARK ? text : null;
}

export function readStoredTheme(storage = browserStorage) {
  return normalizeTheme(storage?.get?.(THEME_STORAGE_KEY));
}

export function writeStoredTheme(theme, storage = browserStorage) {
  const next = normalizeTheme(theme) ?? THEME.LIGHT;
  storage?.set?.(THEME_STORAGE_KEY, next);
  return next;
}

export function systemPrefersDark(matchMedia) {
  if (typeof matchMedia !== "function") return false;
  try {
    return matchMedia("(prefers-color-scheme: dark)")?.matches === true;
  } catch {
    return false;
  }
}

/** Stored preference first, then the system preference, then light. */
export function resolveInitialTheme({ storage = browserStorage, matchMedia } = {}) {
  return readStoredTheme(storage) ?? (systemPrefersDark(matchMedia) ? THEME.DARK : THEME.LIGHT);
}

/** Applies the theme to the document root; returns the normalised theme. */
export function applyTheme(theme, root) {
  const next = normalizeTheme(theme) ?? THEME.LIGHT;
  const element = root ?? (typeof document !== "undefined" ? document.documentElement : null);
  if (!element) return next;
  if (element.classList?.toggle) element.classList.toggle(DARK_CLASS, next === THEME.DARK);
  if (typeof element.setAttribute === "function") element.setAttribute("data-theme", next);
  if (element.style) element.style.colorScheme = next;
  return next;
}

export function createThemeStore({
  storage = browserStorage,
  root = null,
  matchMedia = null,
} = {}) {
  let theme = null;

  const targetRoot = () =>
    root ?? (typeof document !== "undefined" ? document.documentElement : null);
  const media = () =>
    matchMedia ?? (typeof window !== "undefined" ? window.matchMedia?.bind(window) : undefined);

  function init() {
    theme = resolveInitialTheme({ storage, matchMedia: media() });
    applyTheme(theme, targetRoot());
    return theme;
  }

  function current() {
    return theme ?? init();
  }

  function set(next) {
    theme = normalizeTheme(next) ?? THEME.LIGHT;
    writeStoredTheme(theme, storage);
    applyTheme(theme, targetRoot());
    return theme;
  }

  function toggle() {
    return set(current() === THEME.DARK ? THEME.LIGHT : THEME.DARK);
  }

  return { init, current, set, toggle };
}

export const themeStore = createThemeStore();

/**
 * Runs in <head> before first paint so a stored dark theme never flashes the
 * light palette. Kept tiny and wrapped in try/catch for restricted storage.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var e=document.documentElement;e.classList.toggle("dark",t==="dark");e.setAttribute("data-theme",t);e.style.colorScheme=t;}catch(e){}})();`;