import {
  AdvancedMarker,
  InfoWindow,
  Map,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../data/initialData';
import { ScreenView } from '../types/ecotrack';
import {
  GMP_ATTRIBUTION_IDS,
  GMP_MAP_ID,
  isQuotaError,
  triggerQuotaExceeded,
  useMapsConfig,
} from '../utils/googleMaps';
import { ResilientImage } from './ResilientImage';

interface PickupTrackingProps {
  onNavigate: (screen: ScreenView) => void;
}

const HOME_LOCATION: google.maps.LatLngLiteral = {
  lat: 37.7774,
  lng: -122.4168,
};

const ROUTE_WAYPOINTS = [
  {
    position: { lat: 37.7688, lng: -122.429 },
    distanceKm: 1.8,
    etaMin: 19,
    etaClock: '10:30 AM',
    street: 'Oakridge Blvd',
  },
  {
    position: { lat: 37.7712, lng: -122.4254 },
    distanceKm: 1.5,
    etaMin: 16,
    etaClock: '10:27 AM',
    street: 'Cedar Way',
  },
  {
    position: { lat: 37.7736, lng: -122.422 },
    distanceKm: 1.2,
    etaMin: 14,
    etaClock: '10:25 AM',
    street: 'Pinecrest Ave',
  },
  {
    position: { lat: 37.7755, lng: -122.4198 },
    distanceKm: 0.7,
    etaMin: 8,
    etaClock: '10:19 AM',
    street: 'Maple St & 4th',
  },
  {
    position: { lat: 37.7768, lng: -122.4178 },
    distanceKm: 0.2,
    etaMin: 3,
    etaClock: '10:14 AM',
    street: 'Approaching Curb',
  },
];

const FALLBACK_ROUTE_PATH: google.maps.LatLngLiteral[] = [
  ...ROUTE_WAYPOINTS.map((w) => w.position),
  HOME_LOCATION,
];

interface CollectionRouteLayerProps {
  onRouteSummary?: (summary: { distanceKm: number; durationMin: number }) => void;
}

/**
 * Computes and renders the sanitation collection route via the modern Maps JS SDK
 * Routes wrapper (routesLib.Route.computeRoutes), avoiding CORS preflight issues.
 */
const CollectionRouteLayer: React.FC<CollectionRouteLayerProps> = ({
  onRouteSummary,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const mapsLib = useMapsLibrary('maps');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    let cancelled = false;

    const clearPolylines = () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };

    const drawFallbackPolyline = () => {
      clearPolylines();
      const fallbackLine = new mapsLib.Polyline({
        path: FALLBACK_ROUTE_PATH,
        geodesic: true,
        strokeColor: '#00652c',
        strokeOpacity: 0.9,
        strokeWeight: 5,
        map,
      });
      polylinesRef.current = [fallbackLine];
    };

    if (!routesLib) {
      drawFallbackPolyline();
      return () => clearPolylines();
    }

    const request = {
      origin: ROUTE_WAYPOINTS[0].position,
      destination: HOME_LOCATION,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    (routesLib.Route as any)
      .computeRoutes(request)
      .then((res: { routes?: any[] }) => {
        if (cancelled) return;
        const primaryRoute = res?.routes?.[0];
        if (!primaryRoute) {
          drawFallbackPolyline();
          return;
        }

        clearPolylines();
        if (typeof primaryRoute.createPolylines === 'function') {
          const created: google.maps.Polyline[] = primaryRoute.createPolylines();
          created.forEach((polyline) => {
            polyline.setOptions({
              strokeColor: '#00652c',
              strokeOpacity: 0.92,
              strokeWeight: 5,
            });
            polyline.setMap(map);
          });
          polylinesRef.current = created;
        } else {
          drawFallbackPolyline();
        }

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 44,
            right: 44,
            bottom: 92,
            left: 44,
          });
        }

        if (
          onRouteSummary &&
          typeof primaryRoute.distanceMeters === 'number' &&
          typeof primaryRoute.durationMillis === 'number'
        ) {
          onRouteSummary({
            distanceKm: Math.max(0.2, primaryRoute.distanceMeters / 1000),
            durationMin: Math.max(1, Math.round(primaryRoute.durationMillis / 60000)),
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          triggerQuotaExceeded();
        }
        drawFallbackPolyline();
      });

    return () => {
      cancelled = true;
      clearPolylines();
    };
  }, [map, routesLib, mapsLib]);

  return null;
};

export const PickupTracking: React.FC<PickupTrackingProps> = ({ onNavigate }) => {
  const { hasMapsKey } = useMapsConfig();
  const [waypointIndex, setWaypointIndex] = useState(2);
  const [isLiveMoving, setIsLiveMoving] = useState(true);
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: number;
    durationMin: number;
  } | null>(null);
  const [activeInfoWindow, setActiveInfoWindow] = useState<'truck' | 'home' | null>(null);
  const [homeMarkerRef, homeMarker] = useAdvancedMarkerRef();
  const [truckMarkerRef, truckMarker] = useAdvancedMarkerRef();

  const [contactMode, setContactMode] = useState<'none' | 'call' | 'chat'>('none');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<
    { sender: 'driver' | 'resident'; text: string; time: string }[]
  >([
    {
      sender: 'driver',
      text: 'Morning! Heading down Pinecrest Ave now — about 14 minutes out.',
      time: '10:11 AM',
    },
  ]);
  const [showSupportModal, setShowSupportModal] = useState(false);

  useEffect(() => {
    if (!isLiveMoving) return;
    const timer = window.setInterval(() => {
      setWaypointIndex((prev) => (prev + 1) % ROUTE_WAYPOINTS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isLiveMoving]);

  const currentWaypoint = ROUTE_WAYPOINTS[waypointIndex];
  const progressFactor =
    (ROUTE_WAYPOINTS.length - waypointIndex) / ROUTE_WAYPOINTS.length;
  const displayedDistanceKm = routeSummary
    ? Math.max(0.2, +(routeSummary.distanceKm * progressFactor).toFixed(1))
    : currentWaypoint.distanceKm;
  const displayedEtaMin = routeSummary
    ? Math.max(2, Math.round(routeSummary.durationMin * progressFactor))
    : currentWaypoint.etaMin;

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [
      ...prev,
      { sender: 'resident', text: userMsg, time: 'Just now' },
    ]);
    setChatInput('');

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'driver',
          text: 'Got it, thank you! Will use the hydraulic lift by the curb ramp.',
          time: 'Just now',
        },
      ]);
    }, 800);
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-4 pb-16">
      {/* Top Request Header */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-medium text-on-surface-variant">Request ID</span>
            <span className="text-base font-bold font-mono tabular-nums text-on-surface">
              #PK-9042
            </span>
            <span className="inline-flex items-center gap-1.5 bg-secondary-container/40 px-2.5 py-1 rounded-full text-xs text-primary font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              Pickup In Progress
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Residential scheduled bulky &amp; sorted recycling dispatch
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsLiveMoving((prev) => !prev)}
          className="self-start sm:self-auto px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px] text-primary">
            {isLiveMoving ? 'pause' : 'play_arrow'}
          </span>
          <span>{isLiveMoving ? 'Pause Live GPS' : 'Resume Live GPS'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Live Map + Assigned Crew */}
        <div className="lg:col-span-7 space-y-4">
          {/* Interactive Map Card */}
          <section className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden shadow-md bg-surface-container-high">
            {hasMapsKey ? (
              <Map
                defaultCenter={{ lat: 37.7736, lng: -122.422 }}
                defaultZoom={15}
                mapId={GMP_MAP_ID}
                gestureHandling="greedy"
                streetViewControl={false}
                mapTypeControl={false}
                fullscreenControl={false}
                internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                className="w-full h-full"
              >
                <CollectionRouteLayer onRouteSummary={setRouteSummary} />

                {/* Citizen Home Pin */}
                <AdvancedMarker
                  ref={homeMarkerRef}
                  position={HOME_LOCATION}
                  title="Your Pickup Location"
                  onClick={() => setActiveInfoWindow('home')}
                >
                  <div className="flex flex-col items-center cursor-pointer">
                    <div className="bg-surface-container-lowest text-primary px-2.5 py-0.5 rounded-full shadow-md text-center mb-1">
                      <span className="text-[11px] font-semibold whitespace-nowrap">
                        Your Location
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg">
                      <span className="material-symbols-outlined text-[18px]">home_pin</span>
                    </div>
                  </div>
                </AdvancedMarker>

                {/* Moving Collection Vehicle */}
                <AdvancedMarker
                  ref={truckMarkerRef}
                  position={currentWaypoint.position}
                  title="EcoTruck #ET-14"
                  onClick={() => setActiveInfoWindow('truck')}
                >
                  <div className="flex flex-col items-center cursor-pointer">
                    <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-lg ring-4 ring-secondary-fixed/60">
                      <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                        local_shipping
                      </span>
                    </div>
                    <div className="bg-surface-container-lowest text-primary px-2.5 py-0.5 rounded-full shadow-sm text-center mt-1">
                      <span className="text-[11px] font-semibold whitespace-nowrap">
                        EcoTruck #ET-14
                      </span>
                    </div>
                  </div>
                </AdvancedMarker>

                {activeInfoWindow === 'home' && homeMarker && (
                  <InfoWindow
                    anchor={homeMarker}
                    onCloseClick={() => setActiveInfoWindow(null)}
                  >
                    <div className="text-xs text-on-surface p-1">
                      <p className="font-semibold">Residential Curbside Drop</p>
                      <p className="text-on-surface-variant">
                        Apt 4B, Green Meadows Residency
                      </p>
                    </div>
                  </InfoWindow>
                )}

                {activeInfoWindow === 'truck' && truckMarker && (
                  <InfoWindow
                    anchor={truckMarker}
                    onCloseClick={() => setActiveInfoWindow(null)}
                  >
                    <div className="text-xs text-on-surface p-1">
                      <p className="font-semibold">EcoTruck #ET-14 · Marcus Vance</p>
                      <p className="text-on-surface-variant">
                        En route via {currentWaypoint.street} ({displayedEtaMin} min)
                      </p>
                    </div>
                  </InfoWindow>
                )}
              </Map>
            ) : (
              <ResilientImage
                src={ASSETS.cityRouteMap}
                alt="Civic Center live route map"
                className="w-full h-full object-cover"
                fallbackIcon="map"
              />
            )}

            {/* Quick Telemetry HUD Floating Card */}
            <div className="absolute bottom-3 left-3 right-3 z-10 bg-surface/95 backdrop-blur-md rounded-xl p-3 shadow-md flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-[22px]">near_me</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] text-on-surface-variant font-medium truncate">
                    Collection Distance · {currentWaypoint.street}
                  </span>
                  <span className="text-base font-bold text-on-surface tabular-nums">
                    {displayedDistanceKm.toFixed(1)} km away
                  </span>
                </div>
              </div>

              <div className="bg-primary text-on-primary px-3 py-1.5 rounded-lg flex flex-col items-end shadow-xs shrink-0">
                <span className="text-[10px] text-on-primary-container font-medium uppercase tracking-tight">
                  Est. Arrival
                </span>
                <span className="text-sm font-semibold text-on-primary tabular-nums whitespace-nowrap">
                  {displayedEtaMin} min{' '}
                  <span className="text-xs text-on-primary-container font-normal">
                    ({currentWaypoint.etaClock})
                  </span>
                </span>
              </div>
            </div>
          </section>

          {/* Assigned Sanitation Crew & Vehicle Card */}
          <section className="bg-surface-container-lowest rounded-xl p-4 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-on-surface-variant font-semibold">
                Assigned Service Crew
              </span>
              <span className="inline-flex items-center gap-1 text-primary text-xs font-medium">
                <span className="material-symbols-outlined material-symbols-filled text-[15px]">
                  verified
                </span>
                Verified Crew
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <ResilientImage
                  src={ASSETS.driverMarcus}
                  alt="Marcus Vance, Lead Sanitation Specialist"
                  className="w-14 h-14 rounded-full object-cover shadow-xs"
                  fallbackIcon="person"
                />
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-primary rounded-full flex items-center justify-center text-on-primary shadow-xs">
                  <span className="material-symbols-outlined text-[10px]">check</span>
                </div>
              </div>

              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-semibold text-on-surface truncate">
                  Marcus Vance
                </span>
                <span className="text-xs text-on-surface-variant truncate">
                  Lead Sanitation Specialist
                </span>
                <div className="flex items-center gap-1 mt-0.5 text-xs">
                  <span className="material-symbols-outlined material-symbols-filled text-[14px] text-amber-500">
                    star
                  </span>
                  <span className="font-semibold text-on-surface tabular-nums">4.9</span>
                  <span className="text-on-surface-variant">(180+ pickups)</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Call Marcus"
                  onClick={() => setContactMode(contactMode === 'call' ? 'none' : 'call')}
                  className="w-11 h-11 rounded-xl bg-surface-container-high hover:bg-surface-container text-primary flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">phone</span>
                </button>
                <button
                  type="button"
                  aria-label="Send message to Marcus"
                  onClick={() => setContactMode(contactMode === 'chat' ? 'none' : 'chat')}
                  className="w-11 h-11 rounded-xl bg-primary text-on-primary flex items-center justify-center transition-colors hover:bg-surface-tint active:scale-95 shadow-xs cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">chat</span>
                </button>
              </div>
            </div>

            {contactMode === 'call' && (
              <div className="p-3 rounded-xl bg-secondary-container/35 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    call
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-on-surface">
                      Masked Dispatch Line Ready
                    </p>
                    <p className="text-xs text-on-surface-variant font-mono tabular-nums">
                      +1 (206) 555-0194 · Ext. ET-14
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setContactMode('none')}
                  className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-xs font-semibold text-on-surface cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {contactMode === 'chat' && (
              <div className="p-3 rounded-xl bg-surface-container-low space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface">
                    Crew Direct Chat · Marcus Vance
                  </span>
                  <button
                    type="button"
                    onClick={() => setContactMode('none')}
                    className="text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg text-xs ${
                        msg.sender === 'resident'
                          ? 'bg-primary text-on-primary ml-8'
                          : 'bg-surface-container-lowest text-on-surface mr-8'
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Send gate code or curbside note..."
                    className="flex-1 h-10 px-3 rounded-lg bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    type="submit"
                    className="px-3.5 h-10 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-surface-tint cursor-pointer"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}

            {/* Vehicle Specs */}
            <div className="bg-surface-container-low rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-surface-container-highest text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">electric_car</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-on-surface truncate">
                    EcoTruck #ET-14
                  </span>
                  <span className="text-xs text-on-surface-variant">Zero-Emission Compactor</span>
                </div>
              </div>
              <div className="bg-surface-container-lowest px-3 py-1 rounded-lg text-center shrink-0 shadow-xs">
                <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider">
                  Plate
                </span>
                <span className="text-sm font-mono font-semibold text-on-surface tracking-wider">
                  GRN-4821
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Items Checklist, Timeline, Tips & Support */}
        <div className="lg:col-span-5 space-y-4">
          {/* Items Scheduled for Collection */}
          <section className="bg-surface-container-lowest rounded-xl p-4 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-on-surface">Items for Collection</h2>
              <span className="text-xs text-on-surface-variant font-medium">2 Categories</span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-start gap-3 p-2.5 rounded-lg bg-surface-container-low">
                <div className="w-8 h-8 rounded-lg bg-surface-container-highest text-primary flex items-center justify-center shrink-0 mt-0.5">
                  <span className="material-symbols-outlined text-[18px]">recycling</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm font-semibold text-on-surface">
                    3 Bags Sorted Plastic &amp; Paper
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Standard 50L transparent municipal recycling bags
                  </span>
                </div>
                <span className="material-symbols-outlined material-symbols-filled text-primary text-[20px]">
                  check_circle
                </span>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-lg bg-surface-container-low">
                <div className="w-8 h-8 rounded-lg bg-surface-container-highest text-secondary flex items-center justify-center shrink-0 mt-0.5">
                  <span className="material-symbols-outlined text-[18px]">microwave</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm font-semibold text-on-surface">
                    1 Broken Microwave
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Bulky electronic waste (E-waste protocol)
                  </span>
                </div>
                <span className="material-symbols-outlined material-symbols-filled text-primary text-[20px]">
                  check_circle
                </span>
              </div>
            </div>
          </section>

          {/* Detailed Vertical Timeline Progress Steps */}
          <section className="bg-surface-container-lowest rounded-xl p-4 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-on-surface">Tracking History</h2>
              <span className="text-xs text-primary font-medium">Real-time GPS Active</span>
            </div>

            <div className="relative pl-1">
              {[
                {
                  title: 'Request Submitted',
                  time: 'Oct 24, 02:15 PM',
                  desc: 'Pickup registered via mobile resident portal',
                  state: 'done',
                },
                {
                  title: 'Municipal Approved',
                  time: 'Oct 24, 04:30 PM',
                  desc: 'Waste category verified by Ward 4 Logistics Hub',
                  state: 'done',
                },
                {
                  title: 'Worker & Vehicle Assigned',
                  time: 'Oct 25, 08:00 AM',
                  desc: 'Marcus Vance dispatched with EcoTruck #ET-14',
                  state: 'done',
                },
                {
                  title: 'Pickup In Progress / En Route',
                  time: 'Now',
                  desc: `Crew is on final approach via ${currentWaypoint.street}`,
                  state: 'active',
                },
                {
                  title: 'Collection Completed',
                  time: `Est. ${currentWaypoint.etaClock}`,
                  desc: 'Digital receipt and eco-impact credits issued upon loading',
                  state: 'pending',
                },
              ].map((step, idx, arr) => {
                const isLast = idx === arr.length - 1;
                return (
                  <div
                    key={step.title}
                    className={`relative flex items-start gap-3.5 ${isLast ? '' : 'pb-5'}`}
                  >
                    {!isLast && (
                      <div
                        className={`absolute left-4 top-8 bottom-0 w-0.5 ${
                          step.state === 'done' ? 'bg-primary' : 'bg-surface-container-high'
                        }`}
                      />
                    )}
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center z-10 shrink-0 ${
                        step.state === 'done'
                          ? 'bg-primary text-on-primary shadow-xs'
                          : step.state === 'active'
                          ? 'bg-primary text-on-primary ring-4 ring-secondary-fixed/60 shadow-sm'
                          : 'bg-surface-container-high text-on-surface-variant/60'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {step.state === 'done'
                          ? 'check'
                          : step.state === 'active'
                          ? 'local_shipping'
                          : 'done_all'}
                      </span>
                    </div>

                    <div
                      className={`flex flex-col flex-1 min-w-0 ${
                        step.state === 'active'
                          ? 'bg-surface-container-low p-2.5 rounded-xl'
                          : step.state === 'pending'
                          ? 'opacity-65 pt-0.5'
                          : 'pt-0.5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            step.state === 'active' ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {step.title}
                        </span>
                        <span
                          className={`text-[11px] tabular-nums shrink-0 ${
                            step.state === 'active'
                              ? 'bg-primary text-on-primary px-2 py-0.5 rounded-full font-semibold'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {step.time}
                        </span>
                      </div>
                      <span className="text-xs text-on-surface-variant mt-0.5">{step.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Instruction & Tips Box */}
          <div className="bg-surface-container-low rounded-xl p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-surface-container-highest text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">lightbulb</span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Please ensure electronic items are kept dry and curbside pathway remains unobstructed
              for vehicle hydraulic lift.
            </p>
          </div>

          {/* Reschedule / Support */}
          <div className="pt-1 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowSupportModal((prev) => !prev)}
              className="w-full py-3 px-4 rounded-xl text-primary text-sm font-semibold hover:bg-surface-container-high/60 transition-colors cursor-pointer"
            >
              Need to reschedule or cancel?
            </button>

            {showSupportModal && (
              <div className="w-full p-3.5 rounded-xl bg-surface-container-lowest shadow-xs space-y-2.5">
                <p className="text-xs text-on-surface-variant">
                  Because EcoTruck #ET-14 is already en route, you can reschedule for tomorrow&apos;s
                  window or message Marcus directly above.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('pickups')}
                    className="flex-1 py-2 px-3 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                  >
                    Open Schedule Pickups
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSupportModal(false)}
                    className="py-2 px-3 rounded-lg bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer"
                  >
                    Keep Pickup
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <span className="material-symbols-outlined text-[15px]">support_agent</span>
              <span className="text-xs">Municipal Support Helpline: 311 (24/7 Available)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
