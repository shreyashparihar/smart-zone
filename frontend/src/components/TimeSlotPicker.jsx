import React from 'react';

export default function TimeSlotPicker({ timeSlots, selectedHour, onSelectHour }) {
  const activeSlot = timeSlots.find((s) => s.hour === selectedHour);

  return (
    <div className="control-group" style={{ flex: 1, minWidth: '320px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label className="control-label">
          Planning Time Slot (Hourly Only)
        </label>
        <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600 }}>
          {activeSlot ? activeSlot.label : ''}
        </span>
      </div>

      <div className="time-slot-scroll" role="tablist" aria-label="Hourly time slots">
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
              title={slot.label}
            >
              {slot.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
