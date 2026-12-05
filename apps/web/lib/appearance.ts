export type ThemeChoice = "system" | "dark" | "light";
export type TransparencyChoice = "full" | "opaque";

export const THEME_STORAGE_KEY = "lockin.theme";
export const TRANSPARENCY_STORAGE_KEY = "lockin.transparency";

export function resolveTheme(choice: ThemeChoice): "dark" | "light" {
  if (choice !== "system") return choice;
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function applyTheme(choice: ThemeChoice): void {
  const resolved = resolveTheme(choice);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
}

export function applyTransparency(choice: TransparencyChoice): void {
  document.documentElement.dataset.transparency = choice;
}

export function readStoredChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Runs before first paint, from a <script> in <head>. Kept as a string so it
 * cannot drift from the storage keys above without the test failing.
 */
export const APPEARANCE_BOOTSTRAP = `
(function () {
  try {
    var t = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}) || "system";
    var g = localStorage.getItem(${JSON.stringify(TRANSPARENCY_STORAGE_KEY)}) || "full";
    var dark = t === "dark" || (t === "system" && !window.matchMedia("(prefers-color-scheme: light)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.transparency = g;
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch (e) {
    document.documentElement.dataset.theme = "dark";
  }
})();
`;
