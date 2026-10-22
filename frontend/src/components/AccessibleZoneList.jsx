import React, { useState } from 'react';
import { useLanguage } from '../i18n';

export default function AccessibleZoneList({
  zonesWithData,
  currentZoneName,
  onSelectStartingZone,
  onAddToCompare,
  selectedHour,
}) {
  const { t, formatZone } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');

  const getCategoryShort = (level) => {
    if (level === 'high') return t('demand.high');
    if (level === 'medium' || level === 'med') return t('demand.med');
    return t('demand.low');
  };

  // Filter zones by English name OR localized script name
  const filtered = zonesWithData.filter((z) => {
    const formatted = formatZone(z.zone, 'both').toLowerCase();
    const query = searchTerm.toLowerCase().trim();
    return formatted.includes(query) || z.zone.toLowerCase().includes(query);
  });

  return (
    <div className="accessible-zone-list-container" role="region" aria-label="Accessible Zone Demand List">
      <div className="accessible-header">
        <div>
          <h3>{t('accessible.title', { hour: selectedHour })}</h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {t('accessible.subtitle')}
          </p>
        </div>
        <input
          type="search"
          placeholder={t('accessible.filterPlaceholder')}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          aria-label={t('accessible.filterPlaceholder')}
          className="accessible-search-input"
        />
      </div>

      <div className="accessible-table-scroll">
        <table className="accessible-table">
          <thead>
            <tr>
              <th scope="col">{t('accessible.colZone')}</th>
              <th scope="col">{t('accessible.colDemand')}</th>
              <th scope="col">{t('accessible.colCategory')}</th>
              <th scope="col">{t('accessible.colDistance')}</th>
              <th scope="col">{t('accessible.colAction')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((z) => {
              const isCurrent = z.zone === currentZoneName;
              const formattedName = formatZone(z.zone, 'both');

              return (
                <tr key={z.zone} className={isCurrent ? 'row-current-zone' : ''}>
                  <td style={{ fontWeight: 700 }}>
                    {formattedName}{' '}
                    {isCurrent && (
                      <span className="badge-current-pill">{t('recs.youAreHere')}</span>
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
                      {getCategoryShort(z.category.level)}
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
                        {t('recs.addCompare')}
                      </button>
                      {!isCurrent && (
                        <button
                          type="button"
                          className="btn-table-action secondary"
                          onClick={() => onSelectStartingZone(z.zone)}
                        >
                          {t('accessible.setStarting')}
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
