import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { messages } from "./messages.js";

const STORAGE_KEY = "taxi.locale";
const DEFAULT_LOCALE = "en";

const LocaleContext = createContext(null);

function detectInitial() {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored && messages[stored]) return stored;
  const nav = (navigator.language || "en").toLowerCase().slice(0, 2);
  return messages[nav] ? nav : DEFAULT_LOCALE;
}

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(detectInitial);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l) => {
    if (messages[l]) setLocaleState(l);
  }, []);

  const t = useCallback((path) => {
    const parts = path.split(".");
    let cur = messages[locale];
    for (const p of parts) {
      if (cur == null) return path;
      cur = cur[p];
    }
    return cur ?? path;
  }, [locale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
