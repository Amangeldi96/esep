import { useSyncExternalStore } from "react";

// Жарык же караңгы көрүнүш. Демейкиси жарык; тандоо ушул түзмөктө сакталат.
// Барак ачылганда ак болуп жарк этпесин деп index.html да ушул эле ачкычты окуйт.
const KEY = "esep_theme";
const BAR = { light: "#f1f0f5", dark: "#0e0f14" };
const listeners = new Set();

const saved = () => {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

let theme = saved();
const mark = () => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.background = ""; // index.html койгон убактылуу фон
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[theme]);
};
mark();

export const isDark = () => theme === "dark";
export const getTheme = () => theme;
export function setTheme(next) {
  theme = next === "dark" ? "dark" : "light";
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  mark();
  listeners.forEach((fn) => fn());
}
export const useTheme = () => useSyncExternalStore((fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
}, getTheme);
