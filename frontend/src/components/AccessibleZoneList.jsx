import React, { useState } from 'react';

export default function AccessibleZoneList({
  zonesWithData,
  currentZoneName,
  onSelectStartingZone,
  onAddToCompare,
  selectedHour,
  hourThresholds,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = zonesWithData.filter((z) =>
    z.zone.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="accessible-zone-list-container" role="region" aria-label="Accessible Zone Demand List">
      <div className="accessible-header">
        <div>
          <h3>Accessible Zone List View (Hour {selectedHour}:00)</h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            High-contrast, screen-reader accessible tabular overview of all 48 Mumbai region zones.
          </p>
        </div>
        <input
          type="search"
          placeholder="Filter zones..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          aria-label="Filter zones by name"
          className="accessible-search-input"
        />
      </div>

      <div className="accessible-table-scroll">
        <table className="accessible-table">
          <thead>
            <tr>
              <th scope="col">Zone Name</th>
              <th scope="col">Hour Demand</th>
              <th scope="col">Demand Category</th>
              <th scope="col">Approx. Distance</th>
              <th scope="col">Status / Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((z) => {
              const isCurrent = z.zone === currentZoneName;
              return (
                <tr key={z.zone} className={isCurrent ? 'row-current-zone' : ''}>
                  <td style={{ fontWeight: 700 }}>
                    {z.zone}{' '}
                    {isCurrent && (
                      <span className="badge-current-pill">You Are Here</span>
                    )}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800 }}>
                    {z.demand}
                  </td>
                  <td>
                    <span
                      style={{
                        color: z.category.color,
                        fontWeight: 700,
                        fontSize: '0.8rem',
                      }}
                    >
                      {z.category.label}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    {isCurrent ? '0.0 km' : `${z.distanceKm} km`}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-table-action"
                        onClick={() => onAddToCompare(z)}
                      >
                        + Compare
                      </button>
                      {!isCurrent && (
                        <button
                          type="button"
                          className="btn-table-action secondary"
                          onClick={() => onSelectStartingZone(z.zone)}
                        >
                          Set Starting
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
