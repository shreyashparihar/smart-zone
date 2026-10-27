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
  fetchModelPredictions,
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

  // XGBoost ML Prediction State
  const [modelResult, setModelResult] = useState(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState(null);

  // Stage 5: Two-Zone Comparison Selection
  const [compareZones, setCompareZones] = useState({ zoneA: null, zoneB: null });

  // Stage 6: Feedback Modal Visibility
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  // Load prepared baseline JSON on mount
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

  // Fetch ML predictions whenever target hour or starting zone changes
  useEffect(() => {
    let isMounted = true;
    async function getPredictions() {
      try {
        setModelLoading(true);
        const result = await fetchModelPredictions(selectedHour, selectedZoneName);
        if (isMounted) {
          setModelResult(result);
          setModelError(null);
        }
      } catch (err) {
        console.warn('XGBoost backend endpoint unavailable; using baseline estimates:', err);
        if (isMounted) {
          setModelError(err.message);
          setModelResult(null);
        }
      } finally {
        if (isMounted) {
          setModelLoading(false);
        }
      }
    }
    getPredictions();
    return () => {
      isMounted = false;
    };
  }, [selectedHour, selectedZoneName]);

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

  // Hourly demand records for the selected hour from baseline processed dataset
  const currentHourRecords = useMemo(() => {
    const hourKey = String(selectedHour);
    if (datasetPayload && datasetPayload.by_hour && datasetPayload.by_hour[hourKey]) {
      return datasetPayload.by_hour[hourKey];
    }
    return availableZones.map((z) => ({
      zone: z.zone,
      latitude: z.latitude,
      longitude: z.longitude,
      demand: 40,
    }));
  }, [datasetPayload, selectedHour, availableZones]);

  // Dynamic hour-relative thresholds (Tertiles: Low, Moderate, High)
  const hourThresholds = useMemo(() => {
    if (modelResult && modelResult.thresholds) {
      const { min_predicted_demand, max_predicted_demand, moderate_cutoff, high_cutoff } = modelResult.thresholds;
      return {
        min: min_predicted_demand,
        max: max_predicted_demand,
        t1: moderate_cutoff,
        t2: high_cutoff,
        classify: (demand) => {
          if (demand >= high_cutoff) {
            return {
              level: 'high',
              label: 'High Demand',
              color: '#ff4757',
              radius: 18,
              description: `Top third for this hour (≥ ${high_cutoff})`,
            };
          }
          if (demand >= moderate_cutoff) {
            return {
              level: 'medium',
              label: 'Moderate Demand',
              color: '#ffa502',
              radius: 14,
              description: `Mid third for this hour (${moderate_cutoff} – ${high_cutoff})`,
            };
          }
          return {
            level: 'low',
            label: 'Low Demand',
            color: '#70a1ff',
            radius: 10,
            description: `Lower third for this hour (< ${moderate_cutoff})`,
          };
        },
      };
    }
    return computeHourRelativeThresholds(currentHourRecords);
  }, [modelResult, currentHourRecords]);

  // Merged zones with demand and category for the selected hour
  const zonesWithData = useMemo(() => {
    if (modelResult && modelResult.predictions && modelResult.predictions.length > 0) {
      return modelResult.predictions.map((p) => {
        const levelLower = (p.demand_level || 'Low').toLowerCase();
        const categoryLevel = levelLower === 'moderate' ? 'medium' : levelLower;
        return {
          zone: p.zone,
          latitude: p.latitude,
          longitude: p.longitude,
          demand: p.predicted_demand,
          predictedDemand: p.predicted_demand,
          demandScore: p.demand_score,
          category: {
            level: categoryLevel,
            label: `${p.demand_level} Demand`,
            color: p.level_color || (categoryLevel === 'high' ? '#ff4757' : categoryLevel === 'medium' ? '#ffa502' : '#70a1ff'),
            radius: p.demand_level === 'High' ? 18 : p.demand_level === 'Moderate' ? 14 : 10,
          },
          distanceKm: p.approx_distance_km,
          isCurrent: p.is_current,
          isModelPrediction: true,
          isSyntheticDemo: true,
        };
      });
    }

    // Resilient offline fallback using precomputed baseline dataset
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
        predictedDemand: demand,
        category,
        distanceKm,
        isCurrent,
        isModelPrediction: false,
        isSyntheticDemo: true,
      };
    });
  }, [modelResult, availableZones, currentHourRecords, hourThresholds, selectedZoneName, currentZoneBase]);

  // Active current zone object with hourly demand
  const currentZoneObj = useMemo(() => {
    return zonesWithData.find((z) => z.zone === selectedZoneName) || zonesWithData[0];
  }, [zonesWithData, selectedZoneName]);

  // Ranked recommendations for selected zone & hour
  const recommendations = useMemo(() => {
    if (modelResult && modelResult.recommendations && modelResult.recommendations.length > 0) {
      return modelResult.recommendations.map((r) => {
        const levelLower = (r.demand_level || 'Low').toLowerCase();
        const categoryLevel = levelLower === 'moderate' ? 'medium' : levelLower;
        return {
          zone: r.zone,
          latitude: r.latitude,
          longitude: r.longitude,
          demand: r.predicted_demand,
          predictedDemand: r.predicted_demand,
          demandScore: r.demand_score,
          proximityScore: r.norm_proximity_score,
          rankingScore: r.ranking_score,
          distanceKm: r.approx_distance_km,
          rank: r.rank,
          statusLabel: r.status_label,
          category: {
            level: categoryLevel,
            label: `${r.demand_level} Demand`,
            color: r.level_color || (categoryLevel === 'high' ? '#ff4757' : categoryLevel === 'medium' ? '#ffa502' : '#70a1ff'),
            radius: 14,
          },
          reliabilityStatus: "XGBoost ML forecast (synthetic 50k training records — not live taxi trips)",
          travelTimeLabel: "Not available in this version (road routing disabled)",
        };
      });
    }
    return rankZones(selectedZoneName, zonesWithData, 10, false);
  }, [modelResult, selectedZoneName, zonesWithData]);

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





      {modelError && (
        <div style={{ background: '#78350f', color: '#fef3c7', padding: '4px 16px', fontSize: '0.75rem', textAlign: 'center' }}>
          XGBoost Backend Offline • Showing baseline demand demonstration
        </div>
      )}

      {loadError && !modelResult && (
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
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>
                {modelResult ? 'Predicted Demand Index • 70/30 Heuristic' : 'Estimated Demand • 70/30 Heuristic'}
              </div>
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
