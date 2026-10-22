import { useLanguage } from '../i18n';

export default function ZoneComparison({
  zoneA,
  zoneB,
  currentZoneName,
  onClearComparison,
}) {
  const { t, formatZone, formatTradeOff } = useLanguage();

  const getCategoryShort = (level) => {
    if (level === 'high') return t('demand.high');
    if (level === 'medium' || level === 'med') return t('demand.med');
    return t('demand.low');
  };

  if (!zoneA && !zoneB) {
    return (
      <div className="comparison-section">
        <div className="comparison-header">
          <h3>{t('compare.title')}</h3>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          {t('compare.emptyHint')}
        </p>
      </div>
    );
  }

  const tradeOffSummary =
    zoneA && zoneB ? formatTradeOff(zoneA, zoneB, currentZoneName) : null;

  return (
    <div className="comparison-section">
      <div className="comparison-header">
        <h3>{t('compare.title')}</h3>
        <button
          type="button"
          onClick={onClearComparison}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '0.75rem',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          {t('compare.reset')}
        </button>
      </div>

      <div className="comparison-grid">
        {/* Zone A */}
        <div className="comp-box">
          <div className="comp-box-header">
            {zoneA ? formatZone(zoneA.zone, 'both') : t('compare.selectZone1')}
          </div>
          {zoneA ? (
            <>
              <div className="comp-row">
                <span className="comp-row-label">{t('compare.rank')}</span>
                <span className="comp-row-val" style={{ color: 'var(--border-focus)' }}>
                  #{zoneA.rank || '-'}
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">{t('compare.demand')}</span>
                <span className="comp-row-val" style={{ color: zoneA.category.color }}>
                  {zoneA.demand} ({getCategoryShort(zoneA.category.level)})
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">{t('compare.straightLine')}</span>
                <span className="comp-row-val">{zoneA.distanceKm} km</span>
              </div>
            </>
          ) : (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              {t('compare.chooseFromList')}
            </div>
          )}
        </div>

        {/* Zone B */}
        <div className="comp-box">
          <div className="comp-box-header">
            {zoneB ? formatZone(zoneB.zone, 'both') : t('compare.selectZone2')}
          </div>
          {zoneB ? (
            <>
              <div className="comp-row">
                <span className="comp-row-label">{t('compare.rank')}</span>
                <span className="comp-row-val" style={{ color: 'var(--border-focus)' }}>
                  #{zoneB.rank || '-'}
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">{t('compare.demand')}</span>
                <span className="comp-row-val" style={{ color: zoneB.category.color }}>
                  {zoneB.demand} ({getCategoryShort(zoneB.category.level)})
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">{t('compare.straightLine')}</span>
                <span className="comp-row-val">{zoneB.distanceKm} km</span>
              </div>
            </>
          ) : (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              {t('compare.chooseSecondZone')}
            </div>
          )}
        </div>
      </div>

      {tradeOffSummary && (
        <div className="tradeoff-banner">
          <strong>{t('compare.decisionInsight')}</strong> {tradeOffSummary}
        </div>
      )}
    </div>
  );
}
