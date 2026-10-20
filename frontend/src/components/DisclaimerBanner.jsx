import React from 'react';

export default function DisclaimerBanner() {
  return (
    <footer className="disclaimer-banner">
      <div className="disclaimer-text">
        <strong>⚠️ Synthetic Demo Data:</strong> Prediction reliability not validated against
        real-world ride history. Hourly demand is illustrative aggregate demo data.
      </div>
      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
        Distances are straight-line (Haversine) approximations. Road traffic/travel times are future scope.
      </div>
    </footer>
  );
}
