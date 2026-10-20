import React, { useState } from 'react';
// Recommendations list component

export default function RecommendationsList({
  recommendations,
  currentZone,
  onAddToCompare,
  selectedForCompare,
}) {
  const [showTop10, setShowTop10] = useState(false);

  const displayedRecs = showTop10
    ? recommendations.slice(0, 10)
    : recommendations.slice(0, 5);

  return (
    <div className="recs-container">
      {/* Current Zone Card */}
      {currentZone && (
        <div className="current-zone-card">
          <div className="current-zone-info">
            <span className="current-zone-tag">You Are Here</span>
            <h4>{currentZone.zone}</h4>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px' }}>
              {currentZone.demand >= 60
                ? 'High local demand — Consider staying here rather than driving!'
                : 'Local demand is moderate/low. Consider the top recommended zones below.'}
            </div>
          </div>
          <div className="current-zone-stat">
            <div className="value" style={{ color: currentZone.category?.color || '#38bdf8' }}>
              {currentZone.demand}
            </div>
            <div className="label">Local Demand</div>
          </div>
        </div>
      )}

      {/* Recommendations Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        {displayedRecs.map((rec) => {
          const isSelected = selectedForCompare.some((z) => z?.zone === rec.zone);

          return (
            <div
              key={rec.zone}
              className={`rec-card ${isSelected ? 'selected-for-compare' : ''}`}
            >
              <div className="rec-card-top">
                <div className="rec-rank-name">
                  <span className="rank-number">#{rec.rank}</span>
                  <span className="rec-name">{rec.zone}</span>
                </div>
                <button
                  type="button"
                  className="btn-compare-add"
                  onClick={() => onAddToCompare(rec)}
                  title="Add this zone to comparison"
                >
                  {isSelected ? 'In Compare' : '+ Compare'}
                </button>
              </div>

              <div className="rec-metrics">
                <div className="metric-item">
                  <span className="metric-title">Demand Level</span>
                  <span className={`metric-val ${rec.category.level}`}>
                    {rec.demand}{' '}
                    <span style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                      ({rec.category.label.split(' ')[0]})
                    </span>
                  </span>
                </div>
                <div className="metric-item">
                  <span className="metric-title">Approx. Straight-Line</span>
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
            ? '▲ Show Top 5 Destinations'
            : `▼ Expand to Top 10 Destinations (${recommendations.length} total)`}
        </button>
      )}
    </div>
  );
}
