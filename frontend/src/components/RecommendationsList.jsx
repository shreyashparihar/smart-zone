import React, { useState } from 'react';
import { useLanguage } from '../i18n';

export default function RecommendationsList({
  recommendations,
  currentZone,
  onAddToCompare,
  selectedForCompare,
}) {
  const { t, formatZone } = useLanguage();
  const [showTop10, setShowTop10] = useState(false);

  const displayedRecs = showTop10
    ? recommendations.slice(0, 10)
    : recommendations.slice(0, 5);

  const getCategoryShort = (level) => {
    if (level === 'high') return t('demand.high');
    if (level === 'medium' || level === 'med') return t('demand.med');
    return t('demand.low');
  };

  return (
    <div className="recs-container">
      {/* Current Zone Card */}
      {currentZone && (
        <div className="current-zone-card">
          <div className="current-zone-info">
            <span className="current-zone-tag">{t('recs.youAreHere')}</span>
            <h4>{formatZone(currentZone.zone, 'both')}</h4>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px' }}>
              {currentZone.demand >= 60
                ? t('recs.stayHereHigh')
                : t('recs.leaveHereLow')}
            </div>
          </div>
          <div className="current-zone-stat">
            <div className="value" style={{ color: currentZone.category?.color || '#38bdf8' }}>
              {currentZone.demand}
            </div>
            <div className="label">{t('recs.localDemand')}</div>
          </div>
        </div>
      )}

      {/* Recommendations Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        {displayedRecs.map((rec) => {
          const isSelected = selectedForCompare.some((z) => z?.zone === rec.zone);
          const categoryShort = getCategoryShort(rec.category.level);

          return (
            <div
              key={rec.zone}
              className={`rec-card ${isSelected ? 'selected-for-compare' : ''}`}
            >
              <div className="rec-card-top">
                <div className="rec-rank-name">
                  <span className="rank-number">#{rec.rank}</span>
                  <span className="rec-name">{formatZone(rec.zone, 'both')}</span>
                </div>
                <button
                  type="button"
                  className="btn-compare-add"
                  onClick={() => onAddToCompare(rec)}
                  title={t('recs.addCompare')}
                >
                  {isSelected ? t('recs.inCompare') : t('recs.addCompare')}
                </button>
              </div>

              <div className="rec-metrics">
                <div className="metric-item">
                  <span className="metric-title">{t('recs.demandLevel')}</span>
                  <span className={`metric-val ${rec.category.level}`}>
                    {rec.demand}{' '}
                    <span style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                      ({categoryShort})
                    </span>
                  </span>
                </div>
                <div className="metric-item">
                  <span className="metric-title">{t('recs.approxStraightLine')}</span>
                  <span className="metric-val" style={{ color: 'var(--text-primary)' }}>
                    {rec.distanceKm} km
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expand / Collapse Button */}
      {recommendations.length > 5 && (
        <button
          type="button"
          className="btn-expand-recs"
          onClick={() => setShowTop10((prev) => !prev)}
        >
          {showTop10
            ? t('recs.showTop5')
            : t('recs.expandTop10', { count: recommendations.length })}
        </button>
      )}
    </div>
  );
}
