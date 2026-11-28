import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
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
import { auth, googleProvider } from './firebase';
import {
  cancelScheduledPickupInFirestore,
  createScheduledPickupInFirestore,
  createWasteReportInFirestore,
  ensureUserBootstrap,
  markAllNotificationsReadInFirestore,
  markNotificationReadInFirestore,
  markWasteReportResolvedInFirestore,
  rescheduleScheduledPickupInFirestore,
  subscribeToUserData,
  updateHomeAddressInFirestore,
  updateUserPreferencesInFirestore,
  updateUserSectorInFirestore,
} from './services/ecotrackFirestore';
import {
  NotificationItem,
  ScheduledPickup,
  ScreenView,
  SectorOption,
  WasteReport,
} from './types/ecotrack';
import { GOOGLE_MAPS_API_KEY, MapsContext } from './utils/googleMaps';

const STORAGE_KEY = 'ecotrack_state_v1';

interface AppState {
  sectorId: string;
  displayName: string;
  homeAddress: string;
  ecoPoints: number;
  wasteDivertedKg: number;
  pickupsLogged: number;
  remainingQuota: number;
  pickupReminders: boolean;
  crewEtaAlerts: boolean;
  reports: WasteReport[];
  pickups: ScheduledPickup[];
  notifications: NotificationItem[];
}

function loadGuestState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      return {
        sectorId: parsed.sectorId || INITIAL_SECTORS[0].id,
        displayName: parsed.displayName || 'Sarah Jenkins',
        homeAddress: parsed.homeAddress || 'Apt 4B, Green Meadows Residency',
        ecoPoints: parsed.ecoPoints ?? 1450,
        wasteDivertedKg: parsed.wasteDivertedKg ?? 142,
        pickupsLogged: parsed.pickupsLogged ?? 28,
        remainingQuota: parsed.remainingQuota ?? 2,
        pickupReminders: parsed.pickupReminders ?? true,
        crewEtaAlerts: parsed.crewEtaAlerts ?? true,
        reports: parsed.reports || INITIAL_REPORTS,
        pickups: parsed.pickups || INITIAL_PICKUPS,
        notifications: parsed.notifications || INITIAL_NOTIFICATIONS,
      };
    }
  } catch {
    // Ignore storage read failures
  }
  return {
    sectorId: INITIAL_SECTORS[0].id,
    displayName: 'Sarah Jenkins',
    homeAddress: 'Apt 4B, Green Meadows Residency',
    ecoPoints: 1450,
    wasteDivertedKg: 142,
    pickupsLogged: 28,
    remainingQuota: 2,
    pickupReminders: true,
    crewEtaAlerts: true,
    reports: INITIAL_REPORTS,
    pickups: INITIAL_PICKUPS,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [state, setState] = useState<AppState>(loadGuestState);
  const [currentScreen, setCurrentScreen] = useState<ScreenView>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenView>('home');

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [tierModalOpen, setTierModalOpen] = useState(false);
  const [allRouteModalOpen, setAllRouteModalOpen] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setState(loadGuestState());
      return;
    }

    let active = true;
    let unsubscribeData: (() => void) | undefined;

    (async () => {
      try {
        await ensureUserBootstrap(user);
        if (!active) return;
        unsubscribeData = subscribeToUserData(
          user.uid,
          {
            onProfile: (profile) => {
              setState((prev) => ({
                ...prev,
                sectorId: profile.sectorId,
                displayName: profile.displayName,
                ecoPoints: profile.ecoPoints,
                wasteDivertedKg: profile.wasteDivertedKg,
                pickupsLogged: profile.pickupsLogged,
                remainingQuota: profile.remainingQuota,
                pickupReminders: profile.pickupReminders,
                crewEtaAlerts: profile.crewEtaAlerts,
              }));
            },
            onPrivateInfo: (info) => {
              setState((prev) => ({
                ...prev,
                homeAddress: info.homeAddress,
              }));
            },
            onReports: (reports) => {
              setState((prev) => ({ ...prev, reports }));
            },
            onPickups: (pickups) => {
              setState((prev) => ({ ...prev, pickups }));
            },
            onNotifications: (notifications) => {
              setState((prev) => ({ ...prev, notifications }));
            },
          },
          (err) => setFatalError(err)
        );
      } catch (err) {
        if (active) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    })();

    return () => {
      active = false;
      if (unsubscribeData) unsubscribeData();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write failures
    }
  }, [state, user]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const selectedSector: SectorOption =
    INITIAL_SECTORS.find((s) => s.id === state.sectorId) ?? INITIAL_SECTORS[0];

  const unreadCount = state.notifications.filter((n) => n.unread).length;
  const residentFirstName = state.displayName.split(' ')[0] || 'Sarah';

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

  const handleSubmitReport = async (
    draft: Omit<WasteReport, 'id' | 'reportCode' | 'status' | 'timestampLabel' | 'pointsAwarded'>
  ): Promise<WasteReport> => {
    if (user) {
      try {
        return await createWasteReportInFirestore(user.uid, state.ecoPoints, draft);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
        throw err;
      }
    }

    const num = 9800 + state.reports.length + Math.floor(Math.random() * 90);
    const created: WasteReport = {
      ...draft,
      id: `rep_${Date.now()}`,
      reportCode: `#EC-${num}`,
      status: draft.isUrgent ? 'Dispatched' : 'In Progress',
      timestampLabel: 'Just now',
      pointsAwarded: 50,
    };
    const notification: NotificationItem = {
      id: `n-${Date.now()}`,
      title: `Report Logged ${created.reportCode}`,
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

  const handleMarkReportResolved = async (id: string) => {
    if (user) {
      try {
        await markWasteReportResolvedInFirestore(id);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === id ? { ...r, status: 'Resolved' } : r)),
    }));
  };

  const handleCreatePickup = async (
    draft: Omit<ScheduledPickup, 'id' | 'pickupCode' | 'status'>
  ): Promise<ScheduledPickup> => {
    if (user) {
      try {
        return await createScheduledPickupInFirestore(
          user.uid,
          {
            ecoPoints: state.ecoPoints,
            wasteDivertedKg: state.wasteDivertedKg,
            pickupsLogged: state.pickupsLogged,
            remainingQuota: state.remainingQuota,
          },
          draft
        );
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
        throw err;
      }
    }

    const num = 8850 + state.pickups.length + Math.floor(Math.random() * 40);
    const created: ScheduledPickup = {
      ...draft,
      id: `pk_${Date.now()}`,
      pickupCode: `#EP-${num}`,
      status: 'Pending Crew Assignment',
    };
    const notification: NotificationItem = {
      id: `n-${Date.now()}`,
      title: `Pickup Scheduled ${created.pickupCode}`,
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

  const handleCancelPickup = async (id: string) => {
    if (user) {
      try {
        await cancelScheduledPickupInFirestore(user.uid, id, state.remainingQuota);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      remainingQuota: Math.min(4, prev.remainingQuota + 1),
      pickups: prev.pickups.map((p) => (p.id === id ? { ...p, status: 'Cancelled' } : p)),
    }));
  };

  const handleReschedulePickup = async (
    id: string,
    newDateLabel: string,
    newDayShort: string,
    newDayNumber: string,
    newWindow: string
  ) => {
    if (user) {
      try {
        await rescheduleScheduledPickupInFirestore(
          id,
          newDateLabel,
          newDayShort,
          newDayNumber,
          newWindow
        );
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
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

  const handleSelectSector = async (sector: SectorOption) => {
    if (user) {
      try {
        await updateUserSectorInFirestore(user.uid, sector.id);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({ ...prev, sectorId: sector.id }));
  };

  const handleUpdateAddress = async (newAddr: string) => {
    if (user) {
      try {
        await updateHomeAddressInFirestore(
          user.uid,
          user.email || 'resident@ecotrack.city',
          newAddr
        );
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({ ...prev, homeAddress: newAddr }));
  };

  const handleToggleReminders = async (val: boolean) => {
    if (user) {
      try {
        await updateUserPreferencesInFirestore(user.uid, { pickupReminders: val });
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({ ...prev, pickupReminders: val }));
  };

  const handleToggleEtaAlerts = async (val: boolean) => {
    if (user) {
      try {
        await updateUserPreferencesInFirestore(user.uid, { crewEtaAlerts: val });
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({ ...prev, crewEtaAlerts: val }));
  };

  const handleMarkAllRead = async () => {
    if (user) {
      const unreadIds = state.notifications.filter((n) => n.unread).map((n) => n.id);
      try {
        await markAllNotificationsReadInFirestore(user.uid, unreadIds);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  };

  const handleSelectNotification = async (item: NotificationItem) => {
    if (user && item.unread) {
      try {
        await markNotificationReadInFirestore(user.uid, item.id);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
    } else if (!user) {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === item.id ? { ...n, unread: false } : n
        ),
      }));
    }
    if (item.targetScreen) {
      navigateTo(item.targetScreen);
    }
  };

  const hasMapsKey = Boolean(GOOGLE_MAPS_API_KEY);

  const appShell = (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <AppHeader
        currentScreen={currentScreen}
        onNavigate={navigateTo}
        onBack={handleBack}
        unreadCount={unreadCount}
        onOpenNotifications={() => setNotificationsOpen(true)}
        isSignedIn={Boolean(user)}
        userPhotoUrl={user?.photoURL}
        onSignIn={handleSignIn}
      />

      {authError && (
        <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-3">
          <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs flex items-center justify-between gap-2">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 flex flex-col w-full">
        {currentScreen === 'home' && (
          <HomeDashboard
            residentFirstName={residentFirstName}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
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
            user={user}
            displayName={state.displayName}
            selectedSector={selectedSector}
            homeAddress={state.homeAddress}
            onUpdateAddress={handleUpdateAddress}
            ecoPoints={state.ecoPoints}
            wasteDivertedKg={state.wasteDivertedKg}
            pickupsLogged={state.pickupsLogged}
            remainingQuota={state.remainingQuota}
            pickupReminders={state.pickupReminders}
            crewEtaAlerts={state.crewEtaAlerts}
            onToggleReminders={handleToggleReminders}
            onToggleEtaAlerts={handleToggleEtaAlerts}
            onOpenSectorModal={() => setSectorModalOpen(true)}
            onNavigate={navigateTo}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      <BottomNav currentScreen={currentScreen} onNavigate={navigateTo} />

      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={state.notifications}
        onMarkAllRead={handleMarkAllRead}
        onSelectNotification={handleSelectNotification}
      />

      <SectorModal
        isOpen={sectorModalOpen}
        onClose={() => setSectorModalOpen(false)}
        sectors={INITIAL_SECTORS}
        selectedSector={selectedSector}
        onSelectSector={handleSelectSector}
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

  return (
    <MapsContext.Provider value={{ hasMapsKey, quotaExceeded }}>
      {hasMapsKey ? (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en" region="US">
          {appShell}
        </APIProvider>
      ) : (
        appShell
      )}
    </MapsContext.Provider>
  );
}
