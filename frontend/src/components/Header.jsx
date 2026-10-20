import React from 'react';

export default function Header({ onOpenFeedback }) {
  return (
    <header className="app-header">
      <div className="brand-section">
        <div className="brand-badge-logo" aria-hidden="true">
          SZ
        </div>
        <div className="brand-titles">
          <h1>SmartZone Mumbai</h1>
          <p className="brand-subtitle">
            HCI Decision-Support for Cab Drivers • Demand Hotspots & Proximity
          </p>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="btn-feedback"
          onClick={onOpenFeedback}
          title="Optional post-shift ride reporting for project evaluation"
        >
          Report Rides
        </button>
      </div>
    </header>
  );
}
