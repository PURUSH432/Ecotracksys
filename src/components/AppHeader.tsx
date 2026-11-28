import React from 'react';
import { ASSETS } from '../data/initialData';
import { ScreenView, TabScreen } from '../types/ecotrack';
import { EcoLogo } from './EcoLogo';
import { ResilientImage } from './ResilientImage';

interface AppHeaderProps {
  currentScreen: ScreenView;
  onNavigate: (screen: ScreenView) => void;
  onBack: () => void;
  unreadCount: number;
  onOpenNotifications: () => void;
  isSignedIn: boolean;
  userPhotoUrl?: string | null;
  onSignIn: () => void;
}

const TAB_ITEMS: { id: TabScreen; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'reports', label: 'Reports' },
  { id: 'pickups', label: 'Pickups' },
  { id: 'recycling', label: 'Recycling' },
  { id: 'profile', label: 'Profile' },
];

const SCREEN_TITLES: Record<ScreenView, string> = {
  home: 'Home',
  reports: 'Reports',
  pickups: 'Pickups',
  recycling: 'Recycling',
  profile: 'Profile',
  'report-waste': 'Report Issue',
  'pickup-tracking': 'Pickup Details',
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentScreen,
  onNavigate,
  onBack,
  unreadCount,
  onOpenNotifications,
  isSignedIn,
  userPhotoUrl,
  onSignIn,
}) => {
  const isStackScreen = currentScreen === 'report-waste' || currentScreen === 'pickup-tracking';

  return (
    <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 backdrop-blur-xl border-b border-outline-variant/25">
      <div className="max-w-7xl mx-auto h-16 px-4 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
        {/* Left Zone: Back (on mobile stack) + Brand */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          {isStackScreen && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-10 h-10 -ml-1.5 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]">arrow_back</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-primary rounded-lg"
          >
            <EcoLogo className="w-8 h-8 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[16px] font-bold text-primary leading-tight tracking-tight whitespace-nowrap">
                {isStackScreen ? (
                  <span className="lg:hidden">{SCREEN_TITLES[currentScreen]}</span>
                ) : null}
                <span className={isStackScreen ? 'hidden lg:inline' : 'inline'}>EcoTrack</span>
              </span>
              {!isStackScreen && (
                <span className="lg:hidden text-[11px] font-medium text-on-surface-variant leading-tight">
                  {SCREEN_TITLES[currentScreen]}
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Center Zone: Desktop Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {TAB_ITEMS.map((item) => {
            const isActive =
              currentScreen === item.id ||
              (item.id === 'reports' && currentScreen === 'report-waste') ||
              (item.id === 'pickups' && currentScreen === 'pickup-tracking');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Zone: Notifications & Profile / Sign In */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isStackScreen && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative w-11 h-11 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors text-on-surface-variant cursor-pointer"
            >
              <span className="material-symbols-outlined text-[23px]">notifications</span>
              {unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} unread notifications`}
                  className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-error ring-2 ring-surface"
                />
              )}
            </button>
          )}
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open resident profile"
              className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              <ResilientImage
                src={userPhotoUrl || ASSETS.sarahAvatar}
                alt="Resident profile"
                className="w-8 h-8 rounded-full object-cover ring-1 ring-outline-variant/40"
                fallbackIcon="person"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="h-9 px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-surface-tint transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
