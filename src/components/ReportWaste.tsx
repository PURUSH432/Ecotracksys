import {
  AdvancedMarker,
  Map,
  MapMouseEvent,
  useMap,
} from '@vis.gl/react-google-maps';
import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../data/initialData';
import { ScreenView, WasteCategory, WasteReport } from '../types/ecotrack';
import {
  formatCoordinates,
  GMP_ATTRIBUTION_IDS,
  GMP_MAP_ID,
  useMapsConfig,
} from '../utils/googleMaps';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { ResilientImage } from './ResilientImage';

interface ReportWasteProps {
  onSubmitReport: (
    report: Omit<WasteReport, 'id' | 'reportCode' | 'status' | 'timestampLabel' | 'pointsAwarded'>
  ) => Promise<WasteReport>;
  onNavigate: (screen: ScreenView) => void;
}

const CATEGORIES: {
  id: WasteCategory;
  label: string;
  subtitle: string;
  icon: string;
}[] = [
  { id: 'Household Waste', label: 'Household', subtitle: 'Standard bins, bags', icon: 'delete_sweep' },
  { id: 'Plastic Waste', label: 'Plastic', subtitle: 'Bottles, packaging', icon: 'recycling' },
  { id: 'E-Waste', label: 'E-Waste', subtitle: 'Cables, appliances', icon: 'power' },
  { id: 'Construction Waste', label: 'Construction', subtitle: 'Concrete, lumber', icon: 'construction' },
  { id: 'Organic Waste', label: 'Organic', subtitle: 'Food, green yard', icon: 'energy_savings_leaf' },
  { id: 'Illegal Dumping', label: 'Illegal Dump', subtitle: 'Bulk fly-tipping', icon: 'warning' },
];

const DEFAULT_HOTSPOT: google.maps.LatLngLiteral = {
  lat: 37.7749,
  lng: -122.4194,
};

const MapCameraSync: React.FC<{ target: google.maps.LatLngLiteral }> = ({
  target,
}) => {
  const map = useMap();
  useEffect(() => {
    if (map) {
      map.panTo(target);
    }
  }, [map, target.lat, target.lng]);
  return null;
};

export const ReportWaste: React.FC<ReportWasteProps> = ({ onSubmitReport, onNavigate }) => {
  const { hasMapsKey } = useMapsConfig();
  const [selectedCategory, setSelectedCategory] = useState<WasteCategory>('Illegal Dumping');
  const [photoUrl, setPhotoUrl] = useState<string>(ASSETS.wasteEvidence);
  const [hasPhoto, setHasPhoto] = useState<boolean>(true);
  const [address, setAddress] = useState<string>('Corner of Elm & 5th Ave, Near Public Park');
  const [markerPos, setMarkerPos] = useState<google.maps.LatLngLiteral>(DEFAULT_HOTSPOT);
  const [coordinates, setCoordinates] = useState<string>(
    formatCoordinates(DEFAULT_HOTSPOT.lat, DEFAULT_HOTSPOT.lng)
  );
  const [description, setDescription] = useState<string>(
    '4 large black industrial contractor bags dumped overnight blocking the pedestrian curb ramp.'
  );
  const [isUrgent, setIsUrgent] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedReport, setSubmittedReport] = useState<WasteReport | null>(null);
  const [showMapPicker, setShowMapPicker] = useState<boolean>(true);
  const [pinPos, setPinPos] = useState<{ x: number; y: number }>({ x: 52, y: 48 });
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        setHasPhoto(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const updatePinLocation = (pos: google.maps.LatLngLiteral) => {
    setMarkerPos(pos);
    setCoordinates(formatCoordinates(pos.lat, pos.lng));
  };

  const handleGoogleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    updatePinLocation({ lat: latLng.lat, lng: latLng.lng });
  };

  const handleMarkerDragEnd = (ev: google.maps.MapMouseEvent) => {
    if (!ev.latLng) return;
    updatePinLocation({ lat: ev.latLng.lat(), lng: ev.latLng.lng() });
  };

  const handleFallbackMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(12, Math.min(88, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    setPinPos({ x: xPct, y: yPct });
    const lat = 37.772 + (50 - yPct) * 0.0002;
    const lng = -122.422 + (xPct - 50) * 0.0002;
    updatePinLocation({ lat, lng });
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS unavailable in this browser');
      return;
    }
    setGpsStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        updatePinLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setShowMapPicker(true);
        setGpsStatus('GPS updated');
        window.setTimeout(() => setGpsStatus(null), 2500);
      },
      () => {
        setGpsStatus('Location permission denied');
        window.setTimeout(() => setGpsStatus(null), 2500);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim() || !description.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const created = await onSubmitReport({
        category: selectedCategory,
        address: address.trim(),
        coordinates,
        description: description.trim(),
        isUrgent,
        photoUrl: hasPhoto ? photoUrl : ASSETS.wasteEvidence,
        priority: isUrgent ? 'Emergency' : 'Medium',
      });
      setSubmittedReport(created);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-4 pb-16"
    >
      {/* Citizen Action Network Header */}
      <div className="mb-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container">
            <span className="material-symbols-outlined material-symbols-filled text-[15px]">
              eco
            </span>
          </span>
          <span className="text-xs text-primary font-semibold tracking-wide">
            Citizen Action Network
          </span>
        </div>
        <h1 className="text-xl lg:text-2xl font-semibold text-on-surface tracking-tight mt-1">
          Report Waste Hotspot
        </h1>
        <p className="text-sm text-on-surface-variant mt-0.5">
          Help keep our city clean by reporting waste hotspots or illegal dumping.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Category, Description, Urgency, Submit */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Waste Category Grid */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-on-surface">
                Select Waste Category
              </label>
              <span className="text-[11px] font-medium text-on-surface-variant">Required</span>
            </div>

            <div
              role="radiogroup"
              aria-label="Waste Categories"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            >
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`text-left p-3 rounded-xl transition-all duration-150 flex items-center gap-3 active:scale-[0.98] cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-on-primary shadow-md'
                        : 'bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container-low'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-on-primary/20 text-on-primary'
                          : 'bg-surface-container-high text-on-surface-variant'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[21px] ${
                          isSelected ? 'material-symbols-filled' : ''
                        }`}
                      >
                        {cat.icon}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-tight truncate ${
                          isSelected ? 'text-on-primary' : 'text-on-surface'
                        }`}
                      >
                        {cat.label}
                      </p>
                      <p
                        className={`text-[11px] truncate mt-0.5 ${
                          isSelected ? 'text-on-primary-container font-medium' : 'text-on-surface-variant'
                        }`}
                      >
                        {cat.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Description Input Card */}
          <section className="p-4 rounded-xl bg-surface-container-lowest shadow-xs flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wasteDescription"
                className="text-sm font-semibold text-on-surface"
              >
                Incident Description
              </label>
              <span className="text-[11px] text-on-surface-variant font-mono tabular-nums">
                {description.length}/300
              </span>
            </div>
            <textarea
              id="wasteDescription"
              rows={3}
              maxLength={300}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe waste severity, volume, hazards, or landmarks (e.g. 4 large bags dumped overnight)..."
              className="w-full p-3 rounded-xl bg-surface-container-low text-on-surface text-sm focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </section>

          {/* Urgency Toggle Card */}
          <section className="p-4 rounded-xl bg-surface-container-lowest shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-error-container text-on-error-container flex items-center justify-center shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[22px]">emergency_home</span>
              </div>
              <div>
                <label
                  htmlFor="urgencyToggle"
                  className="text-sm font-semibold text-on-surface block cursor-pointer"
                >
                  Urgent / Hazardous Material
                </label>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Sharp debris, toxic liquids, or immediate road blockage
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0 min-h-[44px]">
              <input
                id="urgencyToggle"
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-12 h-7 bg-surface-container-highest rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[10px] after:left-[2px] after:bg-surface after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-primary shadow-xs" />
            </label>
          </section>

          {/* Hazardous Warning Banner */}
          {isUrgent && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-error-container text-on-error-container flex items-start gap-2.5"
            >
              <span className="material-symbols-outlined text-error text-[20px] shrink-0 mt-0.5">
                warning
              </span>
              <p className="text-xs leading-relaxed">
                <strong>High-Priority Alert:</strong> This dispatches an emergency environmental
                crew for hazardous containment within 45 minutes.
              </p>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isSubmitting || Boolean(submittedReport)}
            className={`w-full h-12 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
              submittedReport
                ? 'bg-secondary text-on-secondary'
                : 'bg-primary text-on-primary hover:bg-surface-tint active:scale-[0.99]'
            } disabled:opacity-80`}
          >
            {isSubmitting ? (
              <>
                <span className="material-symbols-outlined text-[20px] animate-spin">
                  progress_activity
                </span>
                <span>Transmitting to Sanitation HQ...</span>
              </>
            ) : submittedReport ? (
              <>
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                <span>Report Dispatched ({submittedReport.reportCode || submittedReport.id})</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">send_and_archive</span>
                <span>Submit Report &amp; Notify Sanitation Crew</span>
              </>
            )}
          </button>

          {submittedReport && (
            <div className="p-4 rounded-2xl bg-inverse-surface text-inverse-on-surface shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-on-secondary shrink-0">
                  <span className="material-symbols-outlined text-[20px]">check</span>
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    Report Logged {submittedReport.reportCode || submittedReport.id} · +{submittedReport.pointsAwarded} pts
                  </p>
                  <p className="text-xs opacity-90">
                    Sanitation dispatch notified for {submittedReport.address}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="px-3.5 py-2 rounded-lg bg-primary-fixed-dim text-on-primary-fixed text-xs font-semibold hover:brightness-95 transition-all shrink-0 cursor-pointer whitespace-nowrap"
              >
                View My Reports
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Evidence Capture, Location Verification, Guarantee */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Photo Upload Card */}
          <section className="p-4 rounded-xl bg-surface-container-lowest shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  photo_camera
                </span>
                <span className="text-sm font-semibold text-on-surface">Evidence Capture</span>
              </div>
              <span className="text-[11px] text-primary font-semibold">
                {hasPhoto ? '1 Photo Attached' : 'No Photo'}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {hasPhoto ? (
              <div className="relative w-full h-48 rounded-xl overflow-hidden bg-surface-container-low">
                <ResilientImage
                  src={photoUrl}
                  alt="Waste evidence photo"
                  className="w-full h-full object-cover"
                  fallbackIcon="photo_camera"
                  fallbackLabel="Evidence preview"
                />
                <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Replace Photo"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface/95 text-on-surface backdrop-blur-md text-[11px] font-medium shadow-md active:scale-95 transition-transform cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px] text-primary">
                      sync
                    </span>
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasPhoto(false)}
                    aria-label="Delete Photo"
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-error text-on-error shadow-md active:scale-95 transition-transform cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
                <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-lowest/95 backdrop-blur-md shadow-xs">
                  <span className="material-symbols-outlined text-secondary text-[15px]">
                    verified
                  </span>
                  <span className="text-[11px] text-on-surface font-medium">
                    GPS Timestamp Locked
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPhotoUrl(ASSETS.wasteEvidence);
                  setHasPhoto(true);
                }}
                className="w-full h-40 rounded-xl border-2 border-dashed border-outline-variant bg-surface-container-low flex flex-col items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[28px] text-primary">
                  cloud_upload
                </span>
                <span className="text-xs font-medium">
                  Tap to restore sample or upload new evidence
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-11 rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-[20px]">
                add_a_photo
              </span>
              <span>Upload photo from device</span>
            </button>
          </section>

          {/* Location Verification Card */}
          <section className="p-4 rounded-xl bg-surface-container-lowest shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  my_location
                </span>
                <span className="text-sm font-semibold text-on-surface">
                  Location Verification
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  className="text-xs text-secondary font-semibold hover:underline flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <span className="material-symbols-outlined text-[15px]">gps_fixed</span>
                  <span>{gpsStatus || 'Use GPS'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowMapPicker((prev) => !prev)}
                  className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <span>{showMapPicker ? 'Hide Map' : 'Adjust on Map'}</span>
                  <span className="material-symbols-outlined text-[16px]">map</span>
                </button>
              </div>
            </div>

            {showMapPicker && (
              hasMapsKey ? (
                <div className="relative w-full h-56 rounded-xl overflow-hidden ring-1 ring-primary/30 bg-surface-container-high">
                  <Map
                    defaultCenter={markerPos}
                    defaultZoom={15}
                    mapId={GMP_MAP_ID}
                    gestureHandling="greedy"
                    streetViewControl={false}
                    mapTypeControl={false}
                    fullscreenControl={false}
                    internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                    onClick={handleGoogleMapClick}
                    className="w-full h-full"
                  >
                    <MapCameraSync target={markerPos} />
                    <AdvancedMarker
                      position={markerPos}
                      draggable
                      onDragEnd={handleMarkerDragEnd}
                      title="Drag or click map to reposition waste hotspot pin"
                    >
                      <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg ring-4 ring-surface-container-lowest">
                        <span className="material-symbols-outlined text-[20px]">location_on</span>
                      </div>
                    </AdvancedMarker>
                  </Map>
                  <div className="pointer-events-none absolute bottom-2 left-2 bg-surface/92 backdrop-blur-xs px-2.5 py-1 rounded-lg text-[11px] font-medium text-on-surface shadow-xs">
                    Click map or drag pin to fine-tune hotspot
                  </div>
                </div>
              ) : (
                <div
                  onClick={handleFallbackMapClick}
                  className="relative w-full h-40 rounded-xl overflow-hidden cursor-crosshair ring-1 ring-primary/30"
                  title="Click anywhere on map to drop pin"
                >
                  <ResilientImage
                    src={ASSETS.cityRouteMap}
                    alt="Interactive pin selector map"
                    className="w-full h-full object-cover"
                    fallbackIcon="map"
                  />
                  <div
                    className="absolute -translate-x-1/2 -translate-y-full pointer-events-none transition-all duration-150"
                    style={{ left: `${pinPos.x}%`, top: `${pinPos.y}%` }}
                  >
                    <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg">
                      <span className="material-symbols-outlined text-[18px]">location_on</span>
                    </div>
                  </div>
                  <div className="absolute bottom-2 left-2 bg-surface/90 backdrop-blur-xs px-2.5 py-1 rounded-lg text-[11px] font-medium text-on-surface">
                    Tap map to fine-tune pin
                  </div>
                </div>
              )
            )}

            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-container-low">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[16px] text-primary shrink-0">
                  gps_fixed
                </span>
                <span className="text-[11px] text-on-surface-variant font-mono tabular-nums truncate">
                  {coordinates}
                </span>
              </div>
              <span className="text-[11px] font-medium text-primary shrink-0">Accurate to 3m</span>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="addressInput"
                className="text-xs font-medium text-on-surface-variant"
              >
                Confirmed Street Address
              </label>
              <AddressAutocompleteInput
                id="addressInput"
                required
                value={address}
                onChange={setAddress}
                onPlaceResolved={({ formattedAddress, location }) => {
                  setAddress(formattedAddress);
                  updatePinLocation(location);
                  setShowMapPicker(true);
                }}
                placeholder="Search street address or drop a pin above"
              />
            </div>
          </section>

          {/* Guarantee Banner */}
          <div className="p-3.5 rounded-xl bg-surface-container-high flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                stars
              </span>
            </div>
            <p className="text-xs text-on-surface-variant leading-snug">
              Reports are verified by municipal teams within{' '}
              <span className="font-semibold text-on-surface">2 hours</span>. You will receive{' '}
              <span className="font-semibold text-primary">50 EcoPoints</span> upon field
              validation.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
};
