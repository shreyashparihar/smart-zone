import React, { useState } from 'react';
import { useLanguage } from '../i18n';

export default function FeedbackModal({
  isOpen,
  onClose,
  allZones,
  currentZoneName,
  selectedHour,
  currentDemand,
  currentRank,
  currentScore,
}) {
  const { t, formatZone, formatSlot } = useLanguage();
  const [waitedZone, setWaitedZone] = useState(currentZoneName);
  const [selectedRideCount, setSelectedRideCount] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState(null);

  if (!isOpen) return null;

  const rideOptions = ['0', '1', '2', '3', '4', '5+', t('feedback.skipOption')];

  const handleSubmit = async (overrideCount = null) => {
    const countToSubmit = overrideCount || selectedRideCount;
    if (!countToSubmit) return;

    setSubmitting(true);
    const isSkipped =
      countToSubmit.toLowerCase().includes('skip') ||
      countToSubmit.includes('छोड़ें') ||
      countToSubmit.includes('वगळा') ||
      countToSubmit.includes('છોડો');

    const canonicalCount = isSkipped ? 'Skip / Did not wait in this zone' : countToSubmit;

    const payload = {
      zone: waitedZone || currentZoneName,
      hour: selectedHour,
      time_slot_label: formatSlot(selectedHour),
      reported_ride_count: canonicalCount,
      displayed_demand: currentDemand || null,
      displayed_rank: currentRank || null,
      displayed_score: currentScore || null,
    };

    try {
      // Attempt backend API save
      const res = await fetch('http://127.0.0.1:8000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setSubmittedMessage({
          title: isSkipped ? t('feedback.skippedTitle') : t('feedback.recordedTitle'),
          detail: data.message,
        });
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch {
      // Offline fallback: save to localStorage so submission is never lost
      try {
        const stored = JSON.parse(localStorage.getItem('smartzone_feedback') || '[]');
        stored.push({ ...payload, created_at: new Date().toISOString(), offline: true });
        localStorage.setItem('smartzone_feedback', JSON.stringify(stored));
      } catch (e) {
        console.warn('Local storage fallback error:', e);
      }
      setSubmittedMessage({
        title: isSkipped ? t('feedback.skippedTitle') : t('feedback.offlineTitle'),
        detail: t('feedback.offlineDetail'),
      });
    } finally {
      setSubmitting(false);
      setTimeout(() => {
        setSubmittedMessage(null);
        setSelectedRideCount(null);
        onClose();
      }, 1600);
    }
  };

  const handleSkip = () => {
    handleSubmit('Skip / Did not wait in this zone');
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-content">
        <div className="modal-header">
          <h3>{t('feedback.title')}</h3>
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            aria-label={t('feedback.close')}
          >
            &times;
          </button>
        </div>

        {submittedMessage ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <h4 style={{ color: 'var(--border-focus)', fontSize: '1.05rem', fontWeight: 700 }}>
              {submittedMessage.title}
            </h4>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {submittedMessage.detail}
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div style={{ background: 'var(--bg-primary)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                {t('feedback.reportingWindow')}
              </div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                {formatSlot(selectedHour)} ({selectedHour}:00)
              </div>

              <div style={{ marginTop: '0.6rem' }}>
                <label
                  htmlFor="feedback-zone-select"
                  style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}
                >
                  {t('feedback.zoneWaited')}
                </label>
                <select
                  id="feedback-zone-select"
                  value={waitedZone}
                  onChange={(e) => setWaitedZone(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                    padding: '6px 8px',
                    fontSize: '0.85rem',
                  }}
                >
                  {(allZones || []).map((z) => (
                    <option key={z.zone} value={z.zone}>
                      {formatZone(z.zone, 'both')}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  display: 'block',
                  marginBottom: '0.5rem',
                }}
              >
                {t('feedback.ridesQuestion')}
              </label>
              <div className="feedback-options-grid">
                {rideOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`ride-pill-btn ${selectedRideCount === opt ? 'selected' : ''}`}
                    onClick={() => setSelectedRideCount(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleSkip}
                disabled={submitting}
              >
                {t('feedback.skipBtn')}
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={!selectedRideCount || submitting}
                style={{ opacity: selectedRideCount && !submitting ? 1 : 0.5 }}
              >
                {submitting ? t('feedback.submitting') : t('feedback.submitBtn')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
