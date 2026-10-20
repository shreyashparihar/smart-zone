import React from 'react';
import { generateTradeOffText } from '../services/rankingService';

export default function ZoneComparison({
  zoneA,
  zoneB,
  currentZoneName,
  onClearComparison,
}) {
  if (!zoneA && !zoneB) {
    return (
      <div className="comparison-section">
        <div className="comparison-header">
          <h3>Side-by-Side Zone Comparison</h3>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Select any two zones from the recommendation list or map to compare demand estimates,
          distance, and realistic trade-offs.
        </p>
      </div>
    );
  }

  const tradeOffSummary =
    zoneA && zoneB ? generateTradeOffText(zoneA, zoneB, currentZoneName) : null;

  return (
    <div className="comparison-section">
      <div className="comparison-header">
        <h3>Side-by-Side Zone Comparison</h3>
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
          Reset
        </button>
      </div>

      <div className="comparison-grid">
        {/* Zone A */}
        <div className="comp-box">
          <div className="comp-box-header">
            {zoneA ? zoneA.zone : 'Select Zone 1'}
          </div>
          {zoneA ? (
            <>
              <div className="comp-row">
                <span className="comp-row-label">Rank:</span>
                <span className="comp-row-val" style={{ color: 'var(--border-focus)' }}>
                  #{zoneA.rank || '-'}
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">Demand:</span>
                <span className="comp-row-val" style={{ color: zoneA.category.color }}>
                  {zoneA.demand} ({zoneA.category.label.split(' ')[0]})
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">Straight-Line:</span>
                <span className="comp-row-val">{zoneA.distanceKm} km</span>
              </div>
            </>
          ) : (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Choose a zone from list
            </div>
          )}
        </div>

        {/* Zone B */}
        <div className="comp-box">
          <div className="comp-box-header">
            {zoneB ? zoneB.zone : 'Select Zone 2'}
          </div>
          {zoneB ? (
            <>
              <div className="comp-row">
                <span className="comp-row-label">Rank:</span>
                <span className="comp-row-val" style={{ color: 'var(--border-focus)' }}>
                  #{zoneB.rank || '-'}
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">Demand:</span>
                <span className="comp-row-val" style={{ color: zoneB.category.color }}>
                  {zoneB.demand} ({zoneB.category.label.split(' ')[0]})
                </span>
              </div>
              <div className="comp-row">
                <span className="comp-row-label">Straight-Line:</span>
                <span className="comp-row-val">{zoneB.distanceKm} km</span>
              </div>
            </>
          ) : (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Choose second zone
            </div>
          )}
        </div>
      </div>

      {tradeOffSummary && (
        <div className="tradeoff-banner">
          <strong>Decision Insight:</strong> {tradeOffSummary}
        </div>
      )}
    </div>
  );
}
