import React from 'react';
import { WEEKLY_ROUTE_DAYS } from '../data/initialData';
import { NotificationItem, ScreenView, SectorOption } from '../types/ecotrack';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onSelectNotification,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-background/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div
        className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-outline-variant/50 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-container">
          <div>
            <h2 className="text-base font-bold text-on-surface">Neighborhood Alerts</h2>
            <p className="text-xs text-on-surface-variant">Live dispatch and credit updates</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-primary hover:underline px-2 py-1.5 cursor-pointer"
            >
              Mark all read
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="w-9 h-9 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>
        <div className="overflow-y-auto p-4 space-y-2.5">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNotification(item);
                onClose();
              }}
              className={`w-full text-left p-3.5 rounded-xl transition-colors flex items-start gap-3 cursor-pointer ${
                item.unread
                  ? 'bg-surface-container-low hover:bg-surface-container'
                  : 'bg-surface-container-lowest border border-surface-container hover:bg-surface-container-low'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  item.unread
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-high text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-on-surface truncate">
                    {item.title}
                  </span>
                  <span className="text-[11px] text-on-surface-variant shrink-0">
                    {item.timeAgo}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                  {item.body}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface SectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectors: SectorOption[];
  selectedSector: SectorOption;
  onSelectSector: (sector: SectorOption) => void;
}

export const SectorModal: React.FC<SectorModalProps> = ({
  isOpen,
  onClose,
  sectors,
  selectedSector,
  onSelectSector,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-background/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Change service sector"
    >
      <div
        className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-outline-variant/50 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-container">
          <div>
            <h2 className="text-base font-bold text-on-surface">Select Neighborhood Sector</h2>
            <p className="text-xs text-on-surface-variant">
              Updates route calendar and cleanliness metrics
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sector selector"
            className="w-9 h-9 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-4 space-y-2.5">
          {sectors.map((sector) => {
            const active = sector.id === selectedSector.id;
            return (
              <button
                key={sector.id}
                type="button"
                onClick={() => {
                  onSelectSector(sector);
                  onClose();
                }}
                className={`w-full text-left p-3.5 rounded-xl transition-all flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{sector.name}</p>
                  <p
                    className={`text-xs mt-0.5 ${
                      active ? 'text-on-primary-container' : 'text-on-surface-variant'
                    }`}
                  >
                    {sector.zoneCode} · Clean Index {sector.cleanScore}
                  </p>
                </div>
                {active && (
                  <span className="material-symbols-outlined text-[20px] shrink-0">
                    check_circle
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface TierModalProps {
  isOpen: boolean;
  onClose: () => void;
  ecoPoints: number;
  onNavigate: (screen: ScreenView) => void;
}

export const TierModal: React.FC<TierModalProps> = ({
  isOpen,
  onClose,
  ecoPoints,
  onNavigate,
}) => {
  if (!isOpen) return null;
  const nextTierTarget = 2000;
  const progressPct = Math.min(100, Math.round((ecoPoints / nextTierTarget) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-background/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Eco Impact Tier"
    >
      <div
        className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-outline-variant/50 rounded-full mx-auto mt-3" />
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[24px]">
                  eco
                </span>
              </div>
              <div>
                <h2 className="text-base font-bold text-on-surface">Tier 3 Hero</h2>
                <p className="text-xs text-on-surface-variant">
                  Top 8% contributor in Oakridge Sector 4
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close impact modal"
              className="w-9 h-9 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="bg-surface-container-low p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-on-surface tabular-nums">
                {ecoPoints.toLocaleString()} / {nextTierTarget.toLocaleString()} EcoPoints
              </span>
              <span className="text-primary tabular-nums">{progressPct}% to Tier 4 Steward</span>
            </div>
            <div className="w-full h-2.5 bg-surface-container-highest rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-on-surface-variant pt-1">
              Earn +50 points for verified dumping reports and +35 points per curbside recycling
              verification.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('report-waste');
              }}
              className="py-2.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-surface-tint transition-colors cursor-pointer"
            >
              Report Waste (+50 pts)
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('recycling');
              }}
              className="py-2.5 px-4 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              Sorting Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AllSectorRouteModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectorName: string;
}

export const AllSectorRouteModal: React.FC<AllSectorRouteModalProps> = ({
  isOpen,
  onClose,
  sectorName,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-background/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="All Sector Route Schedule"
    >
      <div
        className="w-full sm:max-w-lg bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-outline-variant/50 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-container">
          <div>
            <h2 className="text-base font-bold text-on-surface">Weekly Sector Route Details</h2>
            <p className="text-xs text-on-surface-variant">{sectorName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close weekly route details"
            className="w-9 h-9 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-4 space-y-2.5 overflow-y-auto">
          {WEEKLY_ROUTE_DAYS.map((day) => (
            <div
              key={day.day}
              className={`p-3.5 rounded-xl flex items-start gap-3 ${
                day.isActive
                  ? 'bg-primary-fixed/25 ring-1 ring-primary'
                  : day.isResting
                  ? 'bg-surface-container-low/60 opacity-80'
                  : 'bg-surface-container-low'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  day.isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-highest text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">{day.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-on-surface">
                    {day.day} · {day.type}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-on-surface-variant">
                    {day.timeWindow}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant mt-1">{day.notes}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
