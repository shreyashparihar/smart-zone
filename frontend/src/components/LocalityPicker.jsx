import { useLanguage } from '../i18n';

export default function LocalityPicker({ zones, selectedZone, onChangeZone }) {
  const { t, formatZone } = useLanguage();

  return (
    <div className="control-group">
      <label htmlFor="locality-select" className="control-label">
        {t('locality.label')}
      </label>
      <div className="zone-select-wrapper">
        <select
          id="locality-select"
          className="zone-select"
          value={selectedZone}
          onChange={(e) => onChangeZone(e.target.value)}
          aria-label={t('locality.selectAria')}
        >
          {zones.map((z) => {
            const formattedName = formatZone(z.zone, 'both');
            const suffix =
              z.zone === 'BKC'
                ? ` ${t('locality.bkcCentroidA')}`
                : z.zone === 'Bandra Kurla Complex'
                ? ` ${t('locality.bkcCentroidB')}`
                : '';

            return (
              <option key={z.zone} value={z.zone}>
                {formattedName}{suffix}
              </option>
            );
          })}
        </select>
      </div>
    </div>
  );
}
