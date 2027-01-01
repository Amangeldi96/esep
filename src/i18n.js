import { useSyncExternalStore } from "react";
import { ru } from "./ru";

// Негизги тил — кыргызча: коддогу сөздөр өзү ачкыч. Орусчасы ru.js'те.
const KEY = "esep_lang";
export const LANGS = [
  { id: "ky", label: "Кыргызча", short: "КЫР" },
  { id: "ru", label: "Русский", short: "РУС" }
];

const saved = () => {
  try {
    return localStorage.getItem(KEY) === "ru" ? "ru" : "ky";
  } catch {
    return "ky";
  }
};

let lang = saved();
const listeners = new Set();
const mark = () => {
  if (typeof document !== "undefined") document.documentElement.lang = lang;
};
mark();

export const getLang = () => lang;
export function setLang(next) {
  lang = next === "ru" ? "ru" : "ky";
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  mark();
  listeners.forEach((fn) => fn());
}
export const useLang = () => useSyncExternalStore((fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
}, getLang);

/** tr("{n}-тендер", { n: 3 }) */
export function tr(text, vars = {}) {
  const line = lang === "ru" ? ru[text] ?? text : text;
  return line.replace(/\{(\w+)\}/g, (all, key) => vars[key] ?? all);
}
