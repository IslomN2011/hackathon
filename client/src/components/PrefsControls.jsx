import { usePrefs } from '../context/PrefsContext.jsx';
import { LANGUAGES } from '../lib/i18n.js';

export function PrefsControls({ compact = false }) {
  const { lang, setLang, theme, setTheme, t } = usePrefs();

  const controlStyle = {
    minHeight: 38,
    padding: compact ? '0 8px' : '0 10px',
    borderRadius: 10,
    border: '1px solid var(--line)',
    background: 'var(--paper)',
    color: 'var(--ink)',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <select
        aria-label="Tilni tanlash"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        style={controlStyle}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Ko'rinish rejimi"
        value={theme}
        onChange={(e) => setTheme(e.target.value)}
        style={controlStyle}
      >
        <option value="auto">{t('theme.auto')}</option>
        <option value="light">{t('theme.light')}</option>
        <option value="dark">{t('theme.dark')}</option>
      </select>
    </div>
  );
}
