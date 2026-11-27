import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../lib/i18n.js';

const PrefsContext = createContext(null);

export function PrefsProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('karvon_lang') || 'uz');
  const [theme, setThemeState] = useState(() => localStorage.getItem('karvon_theme') || 'auto');

  const setLang = useCallback((next) => {
    setLangState(next);
    localStorage.setItem('karvon_lang', next);
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(next);
    localStorage.setItem('karvon_theme', next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'oz' ? 'uz-Cyrl' : lang;
  }, [lang]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'auto' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const t = useCallback(
    (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.uz[key] || key,
    [lang]
  );

  return (
    <PrefsContext.Provider value={{ lang, setLang, theme, setTheme, t }}>
      {children}
    </PrefsContext.Provider>
  );
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs PrefsProvider ichida ishlatilishi kerak.');
  return ctx;
}
