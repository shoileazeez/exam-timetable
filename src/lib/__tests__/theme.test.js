import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "@/lib/browser-storage";
import {
  DARK_CLASS,
  THEME,
  THEME_BOOT_SCRIPT,
  THEME_STORAGE_KEY,
  applyTheme,
  createThemeStore,
  readStoredTheme,
  resolveInitialTheme,
  writeStoredTheme,
} from "@/lib/theme";

function createFakeRoot() {
  const classes = new Set();
  const attributes = {};
  return {
    classList: {
      toggle(name, force) {
        if (force === undefined) {
          if (classes.has(name)) classes.delete(name);
          else classes.add(name);
          return classes.has(name);
        }
        if (force) classes.add(name);
        else classes.delete(name);
        return force;
      },
      contains: (name) => classes.has(name),
    },
    style: {},
    setAttribute(key, value) {
      attributes[key] = value;
    },
    attributes,
  };
}

const darkMedia = () => ({ matches: true });
const lightMedia = () => ({ matches: false });

describe("theme preference", () => {
  it("defaults to light with no stored value and no dark system preference", () => {
    const storage = createMemoryStorage();
    expect(readStoredTheme(storage)).toBeNull();
    expect(resolveInitialTheme({ storage, matchMedia: lightMedia })).toBe(THEME.LIGHT);
  });

  it("follows the system preference when nothing is stored", () => {
    const storage = createMemoryStorage();
    expect(resolveInitialTheme({ storage, matchMedia: darkMedia })).toBe(THEME.DARK);
  });

  it("lets the stored value win over the system preference", () => {
    const storage = createMemoryStorage();
    writeStoredTheme(THEME.LIGHT, storage);
    expect(resolveInitialTheme({ storage, matchMedia: darkMedia })).toBe(THEME.LIGHT);
  });

  it("ignores corrupted stored values and falls back to light", () => {
    const storage = createMemoryStorage();
    storage.set(THEME_STORAGE_KEY, "neon");
    expect(readStoredTheme(storage)).toBeNull();
    expect(resolveInitialTheme({ storage, matchMedia: lightMedia })).toBe(THEME.LIGHT);
    expect(writeStoredTheme("neon", storage)).toBe(THEME.LIGHT);
    expect(storage.get(THEME_STORAGE_KEY)).toBe(THEME.LIGHT);
  });

  it("applies and removes the dark class on the document root", () => {
    const root = createFakeRoot();

    applyTheme(THEME.DARK, root);
    expect(root.classList.contains(DARK_CLASS)).toBe(true);
    expect(root.attributes["data-theme"]).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");

    applyTheme(THEME.LIGHT, root);
    expect(root.classList.contains(DARK_CLASS)).toBe(false);
    expect(root.attributes["data-theme"]).toBe("light");
    expect(root.style.colorScheme).toBe("light");
  });

  it("persists the toggle and restores it in a new store", () => {
    const storage = createMemoryStorage();
    const root = createFakeRoot();
    const store = createThemeStore({ storage, root, matchMedia: lightMedia });

    expect(store.init()).toBe(THEME.LIGHT);
    expect(store.toggle()).toBe(THEME.DARK);
    expect(storage.get(THEME_STORAGE_KEY)).toBe(THEME.DARK);
    expect(root.classList.contains(DARK_CLASS)).toBe(true);

    const restoredRoot = createFakeRoot();
    const restored = createThemeStore({ storage, root: restoredRoot, matchMedia: lightMedia });
    expect(restored.init()).toBe(THEME.DARK);
    expect(restoredRoot.classList.contains(DARK_CLASS)).toBe(true);

    expect(restored.toggle()).toBe(THEME.LIGHT);
    expect(storage.get(THEME_STORAGE_KEY)).toBe(THEME.LIGHT);
    expect(restoredRoot.classList.contains(DARK_CLASS)).toBe(false);
  });

  it("boots dark from the system preference when nothing is stored", () => {
    const storage = createMemoryStorage();
    const root = createFakeRoot();
    const store = createThemeStore({ storage, root, matchMedia: darkMedia });

    expect(store.init()).toBe(THEME.DARK);
    expect(storage.get(THEME_STORAGE_KEY)).toBeNull();
    expect(root.classList.contains(DARK_CLASS)).toBe(true);
  });

  it("ships an inline boot script keyed to the same storage entry", () => {
    expect(THEME_BOOT_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_BOOT_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(THEME_BOOT_SCRIPT).toContain(DARK_CLASS);
  });
});