import React from 'react';
import { ASSETS, WEEKLY_ROUTE_DAYS } from '../data/initialData';
import {
  ScheduledPickup,
  ScreenView,
  SectorOption,
  WasteReport,
} from '../types/ecotrack';
import { ResilientImage } from './ResilientImage';

interface HomeDashboardProps {
  residentFirstName: string;
  isSignedIn: boolean;
  onSignIn: () => void;
  selectedSector: SectorOption;
  ecoPoints: number;
  wasteDivertedKg: number;
  pickupsLogged: number;
  reports: WasteReport[];
  pickups: ScheduledPickup[];
  onNavigate: (screen: ScreenView) => void;
  onOpenSectorModal: () => void;
  onOpenTierModal: () => void;
  onOpenAllRouteModal: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  residentFirstName,
  isSignedIn,
  onSignIn,
  selectedSector,
  ecoPoints,
  wasteDivertedKg,
  pickupsLogged,
  reports,
  pickups,
  onNavigate,
  onOpenSectorModal,
  onOpenTierModal,
  onOpenAllRouteModal,
}) => {
  const latestReport = reports[0];
  const activePickup = pickups.find((p) => p.status !== 'Cancelled');

  return (
    <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-4 pb-24 lg:pb-12">
      {!isSignedIn && (
        <div className="mb-4 p-3.5 rounded-2xl bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-primary text-[20px] shrink-0">
              cloud_sync
            </span>
            <p className="text-xs text-on-surface-variant">
              Sign in with Google to save your waste reports, pickup bookings, and EcoPoints to your account.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="h-9 px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-surface-tint transition-colors shrink-0 self-start sm:self-auto cursor-pointer whitespace-nowrap"
          >
            Sign in with Google
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left / Primary Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Greeting & Location */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col min-w-0">
                <h1 className="text-[22px] lg:text-[26px] leading-tight font-semibold text-on-surface tracking-tight text-balance">
                  Good morning, {residentFirstName}
                </h1>
                <p className="text-xs lg:text-sm text-on-surface-variant mt-0.5">
                  Here is your neighborhood ecological pulse.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenTierModal}
                aria-label="Eco Impact Level"
                className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-secondary-container text-on-secondary-container shadow-xs hover:brightness-95 active:scale-95 transition-all shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                  eco
                </span>
                <span className="text-[11px] font-semibold leading-none">Tier 3 Hero</span>
              </button>
            </div>

            {/* Location Bar */}
            <div className="flex items-center justify-between bg-surface-container-low px-3.5 py-2.5 rounded-xl shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined material-symbols-filled text-[18px] text-primary shrink-0">
                  location_on
                </span>
                <span className="text-xs font-medium text-on-surface truncate">
                  {selectedSector.name}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenSectorModal}
                className="text-xs text-primary font-semibold hover:underline shrink-0 ml-3 min-h-[36px] px-2 cursor-pointer whitespace-nowrap"
              >
                Change
              </button>
            </div>
          </section>

          {/* Community Contribution Stats */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-on-surface">Community Contribution</h2>
              <span className="text-[11px] font-medium text-on-surface-variant">
                Updated 10m ago
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {/* Stat 1 */}
              <div className="bg-surface-container-lowest p-3.5 rounded-2xl shadow-xs flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">delete_sweep</span>
                  </div>
                  <span className="text-[11px] font-semibold text-secondary tabular-nums whitespace-nowrap">
                    +12%
                  </span>
                </div>
                <div>
                  <span className="text-lg sm:text-[22px] leading-tight text-on-surface font-bold tracking-tight tabular-nums block">
                    {wasteDivertedKg} kg
                  </span>
                  <span className="text-[11px] sm:text-xs text-on-surface-variant line-clamp-1">
                    Waste Diverted
                  </span>
                </div>
              </div>

              {/* Stat 2 */}
              <div className="bg-surface-container-lowest p-3.5 rounded-2xl shadow-xs flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                  </div>
                  <span className="text-[11px] font-medium text-on-surface-variant tabular-nums whitespace-nowrap hidden sm:inline">
                    100% on-time
                  </span>
                </div>
                <div>
                  <span className="text-lg sm:text-[22px] leading-tight text-on-surface font-bold tracking-tight tabular-nums block">
                    {pickupsLogged}
                  </span>
                  <span className="text-[11px] sm:text-xs text-on-surface-variant line-clamp-1">
                    Pickups Logged
                  </span>
                </div>
              </div>

              {/* Stat 3 */}
              <div className="bg-surface-container-lowest p-3.5 rounded-2xl shadow-xs flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary shrink-0">
                    <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                      stars
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-tertiary tabular-nums whitespace-nowrap">
                    +220 wk
                  </span>
                </div>
                <div>
                  <span className="text-lg sm:text-[22px] leading-tight text-on-surface font-bold tracking-tight tabular-nums block">
                    {ecoPoints.toLocaleString()}
                  </span>
                  <span className="text-[11px] sm:text-xs text-on-surface-variant line-clamp-1">
                    EcoPoints Earned
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Ergonomic Dual Primary CTA Grid */}
          <section className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('report-waste')}
              className="group relative text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex flex-col justify-between min-h-[144px] overflow-hidden cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-10 h-10 rounded-xl bg-on-primary/15 flex items-center justify-center text-on-primary">
                  <span className="material-symbols-outlined text-[22px]">report_problem</span>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-primary/80 group-hover:translate-x-0.5 transition-transform">
                  arrow_forward
                </span>
              </div>
              <div className="flex flex-col mt-3">
                <span className="text-base font-bold leading-tight">Report Waste</span>
                <span className="text-xs text-on-primary/85 line-clamp-2 mt-1">
                  Report illegal dumping or bin overflow
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pickups')}
              className="group relative text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-secondary to-tertiary text-on-secondary shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex flex-col justify-between min-h-[144px] overflow-hidden cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-10 h-10 rounded-xl bg-on-secondary/15 flex items-center justify-center text-on-secondary">
                  <span className="material-symbols-outlined text-[22px]">forklift</span>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-secondary/80 group-hover:translate-x-0.5 transition-transform">
                  arrow_forward
                </span>
              </div>
              <div className="flex flex-col mt-3">
                <span className="text-base font-bold leading-tight">Request Pickup</span>
                <span className="text-xs text-on-secondary/85 line-clamp-2 mt-1">
                  Book bulky waste &amp; recyclables pickup
                </span>
              </div>
            </button>
          </section>

          {/* Neighborhood Visual Dispatch Preview */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-on-surface">Sector Cleanliness Hub</h2>
              <span className="text-[11px] font-semibold text-primary">
                Live Snapshot · Inspected Today
              </span>
            </div>
            <div className="relative w-full h-40 sm:h-48 rounded-2xl overflow-hidden shadow-xs">
              <ResilientImage
                src={ASSETS.oakridgeNeighborhood}
                alt="Clean Oakridge neighborhood street with organized sorting bins"
                className="w-full h-full object-cover"
                fallbackIcon="park"
                fallbackLabel="Oakridge Green Zone #4"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-on-background/85 via-on-background/30 to-transparent flex flex-col justify-end p-4">
                <div className="flex items-end justify-between gap-3 text-on-primary">
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-base font-bold text-on-primary truncate">
                      {selectedSector.name.split(',')[0]} Green Zone
                    </span>
                    <span className="text-xs text-on-primary/85 tabular-nums">
                      {selectedSector.cleanScore} Clean Street Index score
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('recycling')}
                    className="px-3 py-1.5 rounded-lg bg-on-primary/20 backdrop-blur-md text-on-primary text-[11px] font-semibold hover:bg-on-primary/30 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    Sector Guide
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right / Secondary Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Next Scheduled Collection Card */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 shadow-xs ring-1 ring-primary/15 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined material-symbols-filled text-primary text-[20px]">
                  notifications_active
                </span>
                <h2 className="text-sm font-semibold text-on-surface truncate">
                  Next Scheduled Collection
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-on-secondary-container bg-secondary-container px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                Confirmed
              </span>
            </div>

            <div className="flex items-center gap-3 bg-surface-container-low p-3 rounded-xl">
              <div className="w-12 h-12 rounded-xl bg-surface-container-highest flex flex-col items-center justify-center text-primary shrink-0">
                <span className="text-[10px] uppercase font-bold text-on-surface-variant leading-none">
                  {activePickup ? activePickup.dayShort : 'TOM'}
                </span>
                <span className="text-base font-bold text-primary tabular-nums mt-0.5 leading-none">
                  {activePickup ? activePickup.dayNumber : '09'}
                </span>
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-sm font-semibold text-on-surface truncate">
                  Recyclable Plastics &amp; Paper
                </span>
                <div className="flex items-center gap-1.5 mt-0.5 text-on-surface-variant text-xs">
                  <span className="material-symbols-outlined text-[14px]">schedule</span>
                  <span className="tabular-nums truncate">
                    Tomorrow at 09:00 AM - 11:30 AM
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5 gap-2">
              <div className="flex items-center gap-1.5 text-on-surface-variant text-xs">
                <span className="material-symbols-outlined text-[16px] text-primary">
                  local_shipping
                </span>
                <span>EcoTruck #ET-14 assigned</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pickup-tracking')}
                className="inline-flex items-center gap-1 text-primary text-sm font-semibold hover:underline min-h-[36px] cursor-pointer whitespace-nowrap"
              >
                <span>Live Route Tracking</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </section>

          {/* Weekly Zone Route Mini Calendar */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">
                  calendar_month
                </span>
                <h2 className="text-sm font-semibold text-on-surface">Weekly Zone Route</h2>
              </div>
              <button
                type="button"
                onClick={onOpenAllRouteModal}
                className="text-xs font-medium text-on-surface-variant hover:text-primary cursor-pointer min-h-[32px] whitespace-nowrap"
              >
                All Sector View
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {WEEKLY_ROUTE_DAYS.map((day) => (
                <button
                  key={day.day}
                  type="button"
                  onClick={onOpenAllRouteModal}
                  className={`flex flex-col items-center p-2 rounded-xl gap-1 text-center transition-colors cursor-pointer ${
                    day.isActive
                      ? 'bg-primary-fixed/30 ring-2 ring-primary'
                      : day.isResting
                      ? 'bg-surface-container-low/50 opacity-65 hover:opacity-90'
                      : 'bg-surface-container-low hover:bg-surface-container'
                  }`}
                >
                  <span
                    className={`text-[11px] leading-tight ${
                      day.isActive ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
                    }`}
                  >
                    {day.day}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      day.isActive
                        ? 'bg-primary text-on-primary shadow-xs'
                        : day.day === 'Mon'
                        ? 'bg-secondary-container text-on-secondary-container'
                        : day.isResting
                        ? 'bg-surface-container text-on-surface-variant'
                        : 'bg-surface-container-highest text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">{day.icon}</span>
                  </div>
                  <span
                    className={`text-[11px] truncate w-full ${
                      day.isActive
                        ? 'text-primary font-bold'
                        : day.isResting
                        ? 'text-on-surface-variant'
                        : 'text-on-surface font-medium'
                    }`}
                  >
                    {day.type}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Interactive Eco Tip Banner */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-tertiary-container text-on-tertiary flex items-center justify-center shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[24px]">lightbulb</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[11px] text-secondary font-bold">Did you know?</span>
              <p className="text-xs text-on-surface line-clamp-2 font-medium mt-0.5">
                Clean plastics increase community batch recycling purity by up to 90%.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recycling')}
              aria-label="Read quick guide"
              className="w-10 h-10 rounded-full bg-surface-container-low text-primary flex items-center justify-center shrink-0 hover:bg-surface-container active:scale-95 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
          </section>

          {/* Recent Activity Feed */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">history</span>
                <h2 className="text-sm font-semibold text-on-surface">Recent Activity</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-primary text-xs font-semibold hover:underline min-h-[32px] cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {latestReport && (
                <button
                  type="button"
                  onClick={() => onNavigate('reports')}
                  className="flex items-start gap-3 text-left hover:bg-surface-container-low/60 p-1.5 -mx-1.5 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[18px]">report</span>
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {latestReport.category} {latestReport.reportCode || latestReport.id}
                      </span>
                      <span className="text-[11px] text-on-surface-variant shrink-0">
                        {latestReport.timestampLabel}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-1">
                      {latestReport.description}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-on-surface-variant">
                      <span className="font-medium text-on-surface">{latestReport.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>Priority {latestReport.priority}</span>
                    </div>
                  </div>
                </button>
              )}

              <div className="w-full h-px bg-surface-container-low" />

              <button
                type="button"
                onClick={() => onNavigate('pickup-tracking')}
                className="flex items-start gap-3 text-left hover:bg-surface-container-low/60 p-1.5 -mx-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 mt-0.5">
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-on-surface truncate">
                      Bi-weekly Pickup Completed
                    </span>
                    <span className="text-[11px] text-on-surface-variant shrink-0">Yesterday</span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    2 bins collected &amp; weighed (14.2 kg)
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-on-surface-variant">
                    <span className="font-semibold text-secondary tabular-nums">+50 pts</span>
                    <span aria-hidden="true">·</span>
                    <span>Verified by Driver #12</span>
                  </div>
                </div>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
