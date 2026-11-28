import { useEffect, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { HomeDashboard } from './components/HomeDashboard';
import {
  AllSectorRouteModal,
  NotificationsModal,
  SectorModal,
  TierModal,
} from './components/Modals';
import { PickupTracking } from './components/PickupTracking';
import { ProfileView } from './components/ProfileView';
import { RecyclingView } from './components/RecyclingView';
import { ReportsView } from './components/ReportsView';
import { ReportWaste } from './components/ReportWaste';
import { SchedulePickup } from './components/SchedulePickup';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_PICKUPS,
  INITIAL_REPORTS,
  INITIAL_SECTORS,
} from './data/initialData';
import {
  NotificationItem,
  ScheduledPickup,
  ScreenView,
  SectorOption,
  WasteReport,
} from './types/ecotrack';

const STORAGE_KEY = 'ecotrack_state_v1';

interface PersistedState {
  sectorId: string;
  homeAddress: string;
  ecoPoints: number;
  wasteDivertedKg: number;
  pickupsLogged: number;
  remainingQuota: number;
  reports: WasteReport[];
  pickups: ScheduledPickup[];
  notifications: NotificationItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // Ignore storage read failures
  }
  return {
    sectorId: INITIAL_SECTORS[0].id,
    homeAddress: 'Apt 4B, Green Meadows Residency',
    ecoPoints: 1450,
    wasteDivertedKg: 142,
    pickupsLogged: 28,
    remainingQuota: 2,
    reports: INITIAL_REPORTS,
    pickups: INITIAL_PICKUPS,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [currentScreen, setCurrentScreen] = useState<ScreenView>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenView>('home');

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [tierModalOpen, setTierModalOpen] = useState(false);
  const [allRouteModalOpen, setAllRouteModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write failures
    }
  }, [state]);

  const selectedSector: SectorOption =
    INITIAL_SECTORS.find((s) => s.id === state.sectorId) ?? INITIAL_SECTORS[0];

  const unreadCount = state.notifications.filter((n) => n.unread).length;

  const navigateTo = (next: ScreenView) => {
    if (next !== currentScreen) {
      if (currentScreen !== 'report-waste' && currentScreen !== 'pickup-tracking') {
        setPreviousScreen(currentScreen);
      }
      setCurrentScreen(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setCurrentScreen(previousScreen || 'home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitReport = (
    draft: Omit<WasteReport, 'id' | 'status' | 'timestampLabel' | 'pointsAwarded'>
  ): WasteReport => {
    const num = 9800 + state.reports.length + Math.floor(Math.random() * 90);
    const created: WasteReport = {
      ...draft,
      id: `#EC-${num}`,
      status: draft.isUrgent ? 'Dispatched' : 'In Progress',
      timestampLabel: 'Just now',
      pointsAwarded: 50,
    };
    const notification: NotificationItem = {
      id: `n-${Date.now()}`,
      title: `Report Logged ${created.id}`,
      body: `Sanitation crew notified for ${created.address}.`,
      timeAgo: 'Just now',
      unread: true,
      icon: 'assignment_late',
      targetScreen: 'reports',
    };
    setState((prev) => ({
      ...prev,
      ecoPoints: prev.ecoPoints + 50,
      reports: [created, ...prev.reports],
      notifications: [notification, ...prev.notifications],
    }));
    return created;
  };

  const handleMarkReportResolved = (id: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === id ? { ...r, status: 'Resolved' } : r)),
    }));
  };

  const handleCreatePickup = (
    draft: Omit<ScheduledPickup, 'id' | 'status'>
  ): ScheduledPickup => {
    const num = 8850 + state.pickups.length + Math.floor(Math.random() * 40);
    const created: ScheduledPickup = {
      ...draft,
      id: `#EP-${num}`,
      status: 'Pending Crew Assignment',
    };
    const notification: NotificationItem = {
      id: `n-${Date.now()}`,
      title: `Pickup Scheduled ${created.id}`,
      body: `Confirmed for ${created.dateLabel} (${created.timeWindow}).`,
      timeAgo: 'Just now',
      unread: true,
      icon: 'local_shipping',
      targetScreen: 'pickups',
    };
    setState((prev) => ({
      ...prev,
      pickupsLogged: prev.pickupsLogged + 1,
      wasteDivertedKg: prev.wasteDivertedKg + created.estimatedWeightKg,
      ecoPoints: prev.ecoPoints + 35,
      remainingQuota: Math.max(0, prev.remainingQuota - 1),
      pickups: [created, ...prev.pickups],
      notifications: [notification, ...prev.notifications],
    }));
    return created;
  };

  const handleCancelPickup = (id: string) => {
    setState((prev) => ({
      ...prev,
      remainingQuota: Math.min(4, prev.remainingQuota + 1),
      pickups: prev.pickups.map((p) => (p.id === id ? { ...p, status: 'Cancelled' } : p)),
    }));
  };

  const handleReschedulePickup = (
    id: string,
    newDateLabel: string,
    newDayShort: string,
    newDayNumber: string,
    newWindow: string
  ) => {
    setState((prev) => ({
      ...prev,
      pickups: prev.pickups.map((p) =>
        p.id === id
          ? {
              ...p,
              dateLabel: newDateLabel,
              dayShort: newDayShort,
              dayNumber: newDayNumber,
              timeWindow: newWindow,
            }
          : p
      ),
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader
        currentScreen={currentScreen}
        onNavigate={navigateTo}
        onBack={handleBack}
        unreadCount={unreadCount}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      <main className="flex-1 flex flex-col w-full">
        {currentScreen === 'home' && (
          <HomeDashboard
            selectedSector={selectedSector}
            ecoPoints={state.ecoPoints}
            wasteDivertedKg={state.wasteDivertedKg}
            pickupsLogged={state.pickupsLogged}
            reports={state.reports}
            pickups={state.pickups}
            onNavigate={navigateTo}
            onOpenSectorModal={() => setSectorModalOpen(true)}
            onOpenTierModal={() => setTierModalOpen(true)}
            onOpenAllRouteModal={() => setAllRouteModalOpen(true)}
          />
        )}

        {currentScreen === 'report-waste' && (
          <ReportWaste onSubmitReport={handleSubmitReport} onNavigate={navigateTo} />
        )}

        {currentScreen === 'pickups' && (
          <SchedulePickup
            pickups={state.pickups}
            defaultAddress={state.homeAddress}
            remainingQuota={state.remainingQuota}
            onCreatePickup={handleCreatePickup}
            onCancelPickup={handleCancelPickup}
            onReschedulePickup={handleReschedulePickup}
            onNavigate={navigateTo}
          />
        )}

        {currentScreen === 'pickup-tracking' && <PickupTracking onNavigate={navigateTo} />}

        {currentScreen === 'reports' && (
          <ReportsView
            reports={state.reports}
            onNavigate={navigateTo}
            onMarkResolved={handleMarkReportResolved}
          />
        )}

        {currentScreen === 'recycling' && <RecyclingView onNavigate={navigateTo} />}

        {currentScreen === 'profile' && (
          <ProfileView
            selectedSector={selectedSector}
            homeAddress={state.homeAddress}
            onUpdateAddress={(newAddr) =>
              setState((prev) => ({ ...prev, homeAddress: newAddr }))
            }
            ecoPoints={state.ecoPoints}
            wasteDivertedKg={state.wasteDivertedKg}
            pickupsLogged={state.pickupsLogged}
            remainingQuota={state.remainingQuota}
            onOpenSectorModal={() => setSectorModalOpen(true)}
            onNavigate={navigateTo}
          />
        )}
      </main>

      <BottomNav currentScreen={currentScreen} onNavigate={navigateTo} />

      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={state.notifications}
        onMarkAllRead={() =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
          }))
        }
        onSelectNotification={(item) => {
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === item.id ? { ...n, unread: false } : n
            ),
          }));
          if (item.targetScreen) {
            navigateTo(item.targetScreen);
          }
        }}
      />

      <SectorModal
        isOpen={sectorModalOpen}
        onClose={() => setSectorModalOpen(false)}
        sectors={INITIAL_SECTORS}
        selectedSector={selectedSector}
        onSelectSector={(sector) =>
          setState((prev) => ({ ...prev, sectorId: sector.id }))
        }
      />

      <TierModal
        isOpen={tierModalOpen}
        onClose={() => setTierModalOpen(false)}
        ecoPoints={state.ecoPoints}
        onNavigate={navigateTo}
      />

      <AllSectorRouteModal
        isOpen={allRouteModalOpen}
        onClose={() => setAllRouteModalOpen(false)}
        sectorName={selectedSector.name}
      />
    </div>
  );
}
