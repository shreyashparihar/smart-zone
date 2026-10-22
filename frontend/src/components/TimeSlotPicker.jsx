import { useLanguage } from '../i18n';

export default function TimeSlotPicker({ timeSlots, selectedHour, onSelectHour }) {
  const { t, formatSlot } = useLanguage();

  return (
    <div className="control-group" style={{ flex: 1, minWidth: '320px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label className="control-label">
          {t('timeSlot.label')}
        </label>
        <span style={{ fontSize: '0.72rem', color: '#1a73e8', fontWeight: 600 }}>
          {formatSlot(selectedHour)}
        </span>
      </div>

      <div className="time-slot-scroll" role="tablist" aria-label={t('timeSlot.ariaLabel')}>
        {timeSlots.map((slot) => {
          const isActive = slot.hour === selectedHour;
          return (
            <button
              key={slot.hour}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`time-pill ${isActive ? 'active' : ''}`}
              onClick={() => onSelectHour(slot.hour)}
              title={formatSlot(slot.hour)}
            >
              {slot.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
