import React, { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import LocalityPicker from './components/LocalityPicker';
import TimeSlotPicker from './components/TimeSlotPicker';
import DemandMap from './components/DemandMap';
import RecommendationsList from './components/RecommendationsList';
import ZoneComparison from './components/ZoneComparison';
import FeedbackModal from './components/FeedbackModal';
import { useLanguage } from './i18n';

import {
  HOURLY_TIME_SLOTS,
  getInitialIndiaTimeSlot,
  haversineDistanceKm,
  computeHourRelativeThresholds,
  loadPreparedDemandData,
} from './services/demandDataService';
import { rankZones } from './services/rankingService';

// Static fallback data from Phase 2 in case fetch encounters local CORS or offline state
import fallbackZonesJson from './data/mockZones.json';

export default function App() {
  const { t } = useLanguage();

  // Dataset state loaded from prepared JSON
  const [datasetPayload, setDatasetPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Time & Zone selections
  const [timeSlotInfo] = useState(() => getInitialIndiaTimeSlot());
  const [selectedHour, setSelectedHour] = useState(() => timeSlotInfo.defaultHour);
  const [selectedZoneName, setSelectedZoneName] = useState('Dadar');

  // Stage 5: Two-Zone Comparison Selection
  const [compareZones, setCompareZones] = useState({ zoneA: null, zoneB: null });

  // Stage 6: Feedback Modal Visibility
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  // Load prepared JSON on mount
  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        setLoading(true);
        const data = await loadPreparedDemandData();
        if (isMounted) {
          setDatasetPayload(data);
          setLoadError(null);
        }
      } catch (err) {
        console.warn('Dataset fetch fallback activated:', err);
        if (isMounted) {
          setLoadError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Zones list from loaded JSON (or fallback)
  const availableZones = useMemo(() => {
    if (datasetPayload && datasetPayload.zones) {
      return datasetPayload.zones;
    }
    return fallbackZonesJson;
  }, [datasetPayload]);

  // Current zone coordinates
  const currentZoneBase = useMemo(() => {
    return availableZones.find((z) => z.zone === selectedZoneName) || availableZones[0];
  }, [availableZones, selectedZoneName]);

  // Hourly demand records for the selected hour strictly from the processed dataset
  const currentHourRecords = useMemo(() => {
    const hourKey = String(selectedHour);
    if (datasetPayload && datasetPayload.by_hour && datasetPayload.by_hour[hourKey]) {
      return datasetPayload.by_hour[hourKey];
    }
    // Fallback: estimate
    return availableZones.map((z) => ({
      zone: z.zone,
      latitude: z.latitude,
      longitude: z.longitude,
      demand: 40,
    }));
  }, [datasetPayload, selectedHour, availableZones]);

  // Dynamic hour-relative thresholds (Tertiles: Low, Moderate, High for this specific hour)
  const hourThresholds = useMemo(() => {
    return computeHourRelativeThresholds(currentHourRecords);
  }, [currentHourRecords]);

  // Merged zones with demand and category for the selected hour
  const zonesWithData = useMemo(() => {
    const demandMap = new Map();
    for (const rec of currentHourRecords) {
      demandMap.set(rec.zone, rec.demand);
    }

    return availableZones.map((z) => {
      const demand = demandMap.has(z.zone) ? demandMap.get(z.zone) : 35;
      const category = hourThresholds.classify(demand);
      const isCurrent = z.zone === selectedZoneName;
      const distanceKm = currentZoneBase
        ? haversineDistanceKm(
            currentZoneBase.latitude,
            currentZoneBase.longitude,
            z.latitude,
            z.longitude
          )
        : 0;

      return {
        ...z,
        demand,
        category,
        distanceKm,
        isCurrent,
        isSyntheticDemo: true,
      };
    });
  }, [availableZones, currentHourRecords, hourThresholds, selectedZoneName, currentZoneBase]);

  // Active current zone object with hourly demand
  const currentZoneObj = useMemo(() => {
    return zonesWithData.find((z) => z.zone === selectedZoneName) || zonesWithData[0];
  }, [zonesWithData, selectedZoneName]);

  // Ranked recommendations for selected zone & hour using deterministic Phase 5 ranking heuristic
  const recommendations = useMemo(() => {
    return rankZones(selectedZoneName, zonesWithData, 10, false);
  }, [selectedZoneName, zonesWithData]);

  // Active Time Slot information
  const activeSlot = useMemo(() => {
    return (
      HOURLY_TIME_SLOTS.find((s) => s.hour === selectedHour) || HOURLY_TIME_SLOTS[0]
    );
  }, [selectedHour]);

  // Comparison handler
  const handleAddToCompare = (zoneItem) => {
    setCompareZones((prev) => {
      if (!prev.zoneA) {
        return { ...prev, zoneA: zoneItem };
      }
      if (!prev.zoneB && prev.zoneA.zone !== zoneItem.zone) {
        return { ...prev, zoneB: zoneItem };
      }
      if (prev.zoneA.zone === zoneItem.zone) {
        return prev;
      }
      return { ...prev, zoneB: zoneItem };
    });
  };

  const handleClearComparison = () => {
    setCompareZones({ zoneA: null, zoneB: null });
  };

  return (
    <>
      {/* Stage 1: Fixed Mumbai Context & Navigation */}
      <Header onOpenFeedback={() => setIsFeedbackOpen(true)} />

      {/* Loading & Status Alert Bar */}
      {loading && (
        <div style={{ background: '#0284c7', color: '#fff', padding: '6px 16px', fontSize: '0.8rem', textAlign: 'center' }}>
          {t('status.loading')}
        </div>
      )}

      {loadError && (
        <div style={{ background: '#b91c1c', color: '#fef2f2', padding: '4px 16px', fontSize: '0.75rem', textAlign: 'center' }}>
          {loadError}
        </div>
      )}

      {!timeSlotInfo.isWithinCoverage && (
        <div style={{ background: '#78350f', color: '#fef3c7', padding: '4px 16px', fontSize: '0.75rem', textAlign: 'center' }}>
          {t('status.outsideCoverage', { time: `${timeSlotInfo.defaultHour}:00` })}
        </div>
      )}

      {/* Main Workspace: Map-First Responsive Grid */}
      <main className="main-workspace">
        {/* Left Stage: Map & Quick Controls */}
        <section className="map-stage-container" aria-label="Interactive Heatmap Section">
          {/* Stage 2 & 3: Locality and Time Controls Dock */}
          <div className="controls-dock">
            <LocalityPicker
              zones={availableZones}
              selectedZone={selectedZoneName}
              onChangeZone={setSelectedZoneName}
            />
            <TimeSlotPicker
              timeSlots={HOURLY_TIME_SLOTS}
              selectedHour={selectedHour}
              onSelectHour={setSelectedHour}
            />
          </div>

          {/* Stage 4: Geographic Heatmap */}
          <DemandMap
            zonesWithData={zonesWithData}
            currentZoneName={selectedZoneName}
            selectedHour={selectedHour}
            hourThresholds={hourThresholds}
            onSelectZoneAsStarting={setSelectedZoneName}
            onAddToCompare={handleAddToCompare}
          />
        </section>

        {/* Right Stage: Recommendations & Inline Comparison */}
        <aside className="sidebar-panel" aria-label="Recommendations and Decision Support">
          <div className="panel-header">
            <div>
              <h2>{t('recs.title')}</h2>
            </div>
            <span className="panel-badge">{t('timeSlot.slotBadge', { slot: activeSlot.shortLabel })}</span>
          </div>

          {/* Stage 5: Recommendations List */}
          <RecommendationsList
            recommendations={recommendations}
            currentZone={currentZoneObj}
            onAddToCompare={handleAddToCompare}
            selectedForCompare={[compareZones.zoneA, compareZones.zoneB].filter(Boolean)}
          />

          {/* Stage 5: Inline Side-by-Side Comparison */}
          <ZoneComparison
            zoneA={compareZones.zoneA}
            zoneB={compareZones.zoneB}
            currentZoneName={selectedZoneName}
            onClearComparison={handleClearComparison}
          />
        </aside>
      </main>

      {/* Stage 6: Post-Shift Ride Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        allZones={availableZones}
        currentZoneName={selectedZoneName}
        selectedHour={selectedHour}
        currentDemand={currentZoneObj?.demand}
      />
    </>
  );
}
