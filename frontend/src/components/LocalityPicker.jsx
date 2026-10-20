import React from 'react';

export default function LocalityPicker({ zones, selectedZone, onChangeZone }) {
  return (
    <div className="control-group">
      <label htmlFor="locality-select" className="control-label">
        Your Current Locality (Starting Area)
      </label>
      <div className="zone-select-wrapper">
        <select
          id="locality-select"
          className="zone-select"
          value={selectedZone}
          onChange={(e) => onChangeZone(e.target.value)}
          aria-label="Select your current Mumbai locality"
        >
          {zones.map((z) => (
            <option key={z.zone} value={z.zone}>
              {z.zone} {z.zone === 'BKC' ? '(Bandra Kurla Centroid A)' : ''}
              {z.zone === 'Bandra Kurla Complex' ? '(Centroid B)' : ''}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
