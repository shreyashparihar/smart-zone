import React, { useMemo, useState, useRef, useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, Tooltip } from 'react-leaflet';
import AccessibleZoneList from './AccessibleZoneList';

// Geographic center for Greater Mumbai Metropolitan Region
const MUMBAI_CENTER = [19.076, 72.8777];

// Google Maps style location icon with pulsing blue ring
const googleMapsLocationIcon = L.divIcon({
  className: 'gmaps-location-marker-container',
  html: '<div class="gmaps-pulse-ring"></div><div class="gmaps-location-dot"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
});

export default function DemandMap({
  zonesWithData,
  currentZoneName,
  selectedHour,
  activeSlotLabel,
  hourThresholds,
  onSelectZoneAsStarting,
  onAddToCompare,
}) {
  const [viewMode, setViewMode] = useState('map'); // 'map' or 'list'
  const [tileError, setTileError] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const mapWrapperRef = useRef(null);

  const handleToggleFullScreen = () => {
    if (!isFullScreen) {
      if (mapWrapperRef.current?.requestFullscreen) {
        mapWrapperRef.current.requestFullscreen().catch(() => {});
      }
      setIsFullScreen(true);
    } else {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullScreen(false);
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 150);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Invalidate Leaflet size when toggling fullscreen
  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 180);
    return () => clearTimeout(timer);
  }, [isFullScreen]);

  // Compute map-render positions with micro-jitter for overlapping BKC vs Bandra Kurla Complex
  const processedZones = useMemo(() => {
    return zonesWithData.map((z) => {
      // Visual offset strictly for Leaflet rendering layer so both markers are clickable
      let displayLat = z.latitude;
      let displayLon = z.longitude;
      if (z.zone === 'Bandra Kurla Complex') {
        displayLat += 0.0016;
        displayLon += 0.0022;
      }

      return {
        ...z,
        displayLat,
        displayLon,
      };
    });
  }, [zonesWithData]);

  return (
    <div
      ref={mapWrapperRef}
      className={`leaflet-outer-wrapper ${isFullScreen ? 'is-fullscreen' : ''}`}
    >
      {/* View Switcher Controls */}
      <div className="map-view-toggle-bar">
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn-view-toggle ${viewMode === 'map' ? 'active' : ''}`}
            onClick={() => setViewMode('map')}
            aria-pressed={viewMode === 'map'}
          >
            Geographic Map
          </button>
          <button
            type="button"
            className={`btn-view-toggle ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
          >
            Accessible List View
          </button>
          <button
            type="button"
            className={`btn-view-toggle ${isFullScreen ? 'active' : ''}`}
            onClick={handleToggleFullScreen}
            aria-pressed={isFullScreen}
            title={isFullScreen ? 'Exit Full Screen' : 'Expand to Full Screen'}
          >
            {isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
          </button>
        </div>

        <div className="hour-slice-indicator">
          <span>Time: </span>
          <strong>{activeSlotLabel || `${selectedHour}:00 – ${(selectedHour + 1) % 24}:00`}</strong>
        </div>
      </div>

      {viewMode === 'list' ? (
        <AccessibleZoneList
          zonesWithData={zonesWithData}
          currentZoneName={currentZoneName}
          onSelectStartingZone={onSelectZoneAsStarting}
          onAddToCompare={onAddToCompare}
          selectedHour={selectedHour}
          hourThresholds={hourThresholds}
        />
      ) : (
        <>
          {tileError && (
            <div className="tile-error-banner" role="alert">
              Map tiles are slow or offline. You can switch to the <strong>Accessible List View</strong> anytime.
            </div>
          )}

          <MapContainer
            center={MUMBAI_CENTER}
            zoom={11}
            scrollWheelZoom={true}
            className="leaflet-map-element"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{
                tileerror: () => setTileError(true),
              }}
            />

            {processedZones.map((z) => {
              const isCurrent = z.isCurrent;

              if (isCurrent) {
                return (
                  <Marker
                    key={z.zone}
                    position={[z.displayLat, z.displayLon]}
                    icon={googleMapsLocationIcon}
                  >
                    <Tooltip direction="top" offset={[0, -14]} opacity={0.95}>
                      <span style={{ fontWeight: 700 }}>{z.zone} (You Are Here)</span>: {z.demand} rides (
                      {z.category.label})
                    </Tooltip>

                    <Popup>
                      <div style={{ color: '#0f172a', minWidth: '190px', padding: '4px' }}>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '2px' }}>
                          {z.zone}
                        </div>

                        <div
                          style={{
                            background: '#1a73e8',
                            color: '#ffffff',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontWeight: 700,
                            fontSize: '0.72rem',
                            display: 'inline-block',
                            marginBottom: '6px',
                          }}
                        >
                          You Are Here (Current Locality)
                        </div>

                        <div style={{ fontSize: '0.85rem', marginBottom: '4px' }}>
                          <strong>Estimated Demand:</strong>{' '}
                          <span style={{ color: z.category.color, fontWeight: 800 }}>
                            {z.demand} rides
                          </span>
                        </div>

                        <div style={{ fontSize: '0.76rem', color: '#475569', marginBottom: '4px' }}>
                          <strong>Category:</strong> {z.category.label} ({z.category.description})
                        </div>

                        <button
                          type="button"
                          style={{
                            background: '#0284c7',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '6px 10px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            marginTop: '6px',
                            width: '100%',
                          }}
                          onClick={() => onAddToCompare(z)}
                        >
                          Add to Comparison
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              }

              return (
                <CircleMarker
                  key={z.zone}
                  center={[z.displayLat, z.displayLon]}
                  radius={z.category.radius}
                  pathOptions={{
                    color: z.category.color,
                    fillColor: z.category.color,
                    fillOpacity: 0.65,
                    weight: 1.5,
                  }}
                >
                  <Tooltip direction="top" offset={[0, -10]} opacity={0.95}>
                    <span style={{ fontWeight: 700 }}>{z.zone}</span>: {z.demand} rides ({z.category.label})
                  </Tooltip>

                  <Popup>
                    <div style={{ color: '#0f172a', minWidth: '190px', padding: '4px' }}>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '2px' }}>
                        {z.zone}
                      </div>

                      <div style={{ fontSize: '0.85rem', marginBottom: '4px' }}>
                        <strong>Estimated Demand:</strong>{' '}
                        <span style={{ color: z.category.color, fontWeight: 800 }}>
                          {z.demand} rides
                        </span>
                      </div>

                      <div style={{ fontSize: '0.76rem', color: '#475569', marginBottom: '4px' }}>
                        <strong>Category:</strong> {z.category.label} ({z.category.description})
                      </div>

                      <div style={{ fontSize: '0.8rem', marginBottom: '8px', color: '#334155' }}>
                        <strong>Approx. Distance:</strong> {z.distanceKm} km straight-line
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <button
                          type="button"
                          style={{
                            background: '#0284c7',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '6px 10px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                          onClick={() => onAddToCompare(z)}
                        >
                          Add to Comparison
                        </button>

                        <button
                          type="button"
                          style={{
                            background: '#f8fafc',
                            color: '#0f172a',
                            border: '1px solid #cbd5e1',
                            borderRadius: '4px',
                            padding: '5px 8px',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                          onClick={() => onSelectZoneAsStarting(z.zone)}
                        >
                          Set as My Current Locality
                        </button>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>

          {/* Sleek, Human-Crafted Demand Guide Legend */}
          <div className="map-legend-overlay">
            <div className="legend-title">Demand Guide</div>
            <div className="legend-items-list">
              <div className="legend-item">
                <span className="legend-swatch driver-pos" />
                <span>Current Location</span>
              </div>
              <div className="legend-item">
                <span className="legend-swatch high" />
                <span>High Demand</span>
              </div>
              <div className="legend-item">
                <span className="legend-swatch medium" />
                <span>Moderate Demand</span>
              </div>
              <div className="legend-item">
                <span className="legend-swatch low" />
                <span>Low Demand</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
