import React from 'react';
import { ScreenView, TabScreen } from '../types/ecotrack';

interface BottomNavProps {
  currentScreen: ScreenView;
  onNavigate: (screen: ScreenView) => void;
}

const NAV_ITEMS: { id: TabScreen; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'reports', label: 'Reports', icon: 'assignment_late' },
  { id: 'pickups', label: 'Pickups', icon: 'local_shipping' },
  { id: 'recycling', label: 'Recycling', icon: 'recycling' },
  { id: 'profile', label: 'Profile', icon: 'person' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate }) => {
  if (currentScreen === 'report-waste' || currentScreen === 'pickup-tracking') {
    return null;
  }

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-surface/95 backdrop-blur-xl border-t border-outline-variant/25 shadow-[0_-1px_10px_rgba(19,27,46,0.05)]"
    >
      <div className="flex justify-around items-center h-16 px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-primary font-bold'
                  : 'text-on-surface-variant hover:text-on-surface font-medium'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[23px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[11px] leading-[14px] tracking-[0.02em] whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
