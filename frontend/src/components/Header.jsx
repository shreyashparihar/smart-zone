import { useLanguage } from '../i18n';

export default function Header({ onOpenFeedback }) {
  const { t, language, setLanguage, languages } = useLanguage();

  return (
    <header className="app-header">
      <div className="brand-section">
        <div className="brand-badge-logo" aria-hidden="true">
          SZ
        </div>
        <div className="brand-titles">
          <h1>{t('header.brandTitle')}</h1>
          <p className="brand-subtitle">
            {t('header.brandSubtitle')}
          </p>
        </div>
      </div>

      <div className="header-actions">
        {/* Multilingual Language Switcher */}
        <div className="language-selector-wrapper" title={t('header.language')}>
          <div className="language-select-inner">
            <span className="lang-globe-icon" aria-hidden="true">🌐</span>
            <select
              id="language-select"
              className="language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t('header.language')}
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel} ({lang.code.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          className="btn-feedback"
          onClick={onOpenFeedback}
          title="Optional post-shift ride reporting for project evaluation"
        >
          {t('header.reportRides')}
        </button>
      </div>
    </header>
  );
}
