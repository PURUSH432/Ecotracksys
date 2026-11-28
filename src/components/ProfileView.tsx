import { User } from 'firebase/auth';
import React, { useState } from 'react';
import { ASSETS } from '../data/initialData';
import { ScreenView, SectorOption } from '../types/ecotrack';
import { ResilientImage } from './ResilientImage';

interface ProfileViewProps {
  user: User | null;
  displayName: string;
  selectedSector: SectorOption;
  homeAddress: string;
  onUpdateAddress: (newAddress: string) => void;
  ecoPoints: number;
  wasteDivertedKg: number;
  pickupsLogged: number;
  remainingQuota: number;
  pickupReminders: boolean;
  crewEtaAlerts: boolean;
  onToggleReminders: (val: boolean) => void;
  onToggleEtaAlerts: (val: boolean) => void;
  onOpenSectorModal: () => void;
  onNavigate: (screen: ScreenView) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  displayName,
  selectedSector,
  homeAddress,
  onUpdateAddress,
  ecoPoints,
  wasteDivertedKg,
  pickupsLogged,
  remainingQuota,
  pickupReminders,
  crewEtaAlerts,
  onToggleReminders,
  onToggleEtaAlerts,
  onOpenSectorModal,
  onNavigate,
  onSignIn,
  onSignOut,
}) => {
  const [editing, setEditing] = useState(false);
  const [draftAddress, setDraftAddress] = useState(homeAddress);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftAddress.trim()) {
      onUpdateAddress(draftAddress.trim());
    }
    setEditing(false);
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 lg:px-8 pt-4 pb-24 lg:pb-12 space-y-5">
      {/* Resident Identity Header */}
      <section className="bg-surface-container-lowest rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ResilientImage
            src={user?.photoURL || ASSETS.sarahAvatar}
            alt={displayName}
            className="w-16 h-16 rounded-full object-cover ring-2 ring-secondary-container"
            fallbackIcon="person"
          />
          <div>
            <h1 className="text-xl font-bold text-on-surface">{displayName}</h1>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Tier 3 Hero · {selectedSector.name}
              {user?.email ? ` · ${user.email}` : ''}
            </p>
            <p className="text-xs text-primary font-medium mt-1 tabular-nums">
              {ecoPoints.toLocaleString()} EcoPoints · {wasteDivertedKg} kg diverted ·{' '}
              {pickupsLogged} pickups
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenSectorModal}
            className="px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            Switch Sector
          </button>
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-surface-tint transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Address & Municipal Quota */}
        <section className="bg-surface-container-lowest rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface">Residential Service Address</h2>
            <button
              type="button"
              onClick={() => {
                setDraftAddress(homeAddress);
                setEditing((prev) => !prev);
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              {editing ? 'Cancel' : 'Edit'}
            </button>
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="space-y-2.5">
              <input
                type="text"
                value={draftAddress}
                onChange={(e) => setDraftAddress(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                Save Address
              </button>
            </form>
          ) : (
            <div className="p-3.5 rounded-xl bg-surface-container-low space-y-1">
              <p className="text-sm font-semibold text-on-surface">{homeAddress}</p>
              <p className="text-xs text-on-surface-variant">{selectedSector.zoneCode}</p>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-secondary-container/35 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-on-secondary-fixed-variant">
                Quarterly Special Pickup Allowance
              </p>
              <p className="text-xs text-on-secondary-fixed-variant/90 mt-0.5 tabular-nums">
                {remainingQuota} of 4 free pickups remaining
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pickups')}
              className="px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Book
            </button>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="bg-surface-container-lowest rounded-2xl p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-semibold text-on-surface">Alert Preferences</h2>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-container-low">
            <div>
              <p className="text-sm font-medium text-on-surface">Curbside Evening Reminders</p>
              <p className="text-xs text-on-surface-variant">
                Alert at 7:00 PM before scheduled collection
              </p>
            </div>
            <input
              type="checkbox"
              checked={pickupReminders}
              onChange={(e) => onToggleReminders(e.target.checked)}
              aria-label="Toggle curbside evening reminders"
              className="w-5 h-5 accent-primary cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-container-low">
            <div>
              <p className="text-sm font-medium text-on-surface">Live EcoTruck Arrival Alerts</p>
              <p className="text-xs text-on-surface-variant">
                Notify when crew is within 15 minutes
              </p>
            </div>
            <input
              type="checkbox"
              checked={crewEtaAlerts}
              onChange={(e) => onToggleEtaAlerts(e.target.checked)}
              aria-label="Toggle live EcoTruck arrival alerts"
              className="w-5 h-5 accent-primary cursor-pointer"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
