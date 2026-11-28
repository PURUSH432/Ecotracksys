import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ASSETS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PICKUPS,
  INITIAL_REPORTS,
} from '../data/initialData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  NotificationItem,
  ScheduledPickup,
  ScreenView,
  WasteCategory,
  WasteReport,
} from '../types/ecotrack';

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  sectorId: string;
  ecoPoints: number;
  wasteDivertedKg: number;
  pickupsLogged: number;
  remainingQuota: number;
  pickupReminders: boolean;
  crewEtaAlerts: boolean;
}

export interface CloudUserPrivateInfo {
  uid: string;
  email: string;
  homeAddress: string;
}

function clampStr(value: string, maxLen: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function clampNum(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function formatRelativeTime(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  const diffMs = Date.now() - ts.toDate().getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserBootstrap(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (profileSnap.exists()) {
    try {
      const privSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'info'));
      if (!privSnap.exists()) {
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', user.uid, 'private', 'info'), {
          uid: user.uid,
          email: clampStr(user.email || 'resident@ecotrack.city', 160),
          homeAddress: 'Apt 4B, Green Meadows Residency',
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
    return;
  }

  try {
    const userBatch = writeBatch(db);
    userBatch.set(doc(db, 'users', user.uid), {
      uid: user.uid,
      displayName: clampStr(user.displayName || 'Sarah Jenkins', 80),
      sectorId: 'oakridge-4',
      ecoPoints: 1450,
      wasteDivertedKg: 142,
      pickupsLogged: 28,
      remainingQuota: 2,
      pickupReminders: true,
      crewEtaAlerts: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await userBatch.commit();

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', user.uid, 'private', 'info'), {
      uid: user.uid,
      email: clampStr(user.email || 'resident@ecotrack.city', 160),
      homeAddress: 'Apt 4B, Green Meadows Residency',
      updatedAt: serverTimestamp(),
    });

    // Seed initial resident report (#WM-8492)
    const firstReport = INITIAL_REPORTS[0];
    batch.set(doc(db, 'wasteReports', makeDocId('rep')), {
      reportCode: firstReport.id,
      authorId: user.uid,
      category: firstReport.category,
      address: clampStr(firstReport.address, 200),
      coordinates: clampStr(firstReport.coordinates, 64),
      description: clampStr(firstReport.description, 300),
      isUrgent: firstReport.isUrgent,
      photoUrl: ASSETS.wasteEvidence,
      status: firstReport.status,
      priority: firstReport.priority,
      pointsAwarded: 50,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Seed initial scheduled pickup (#EP-8841)
    const firstPickup = INITIAL_PICKUPS[0];
    batch.set(doc(db, 'scheduledPickups', makeDocId('pk')), {
      pickupCode: firstPickup.id,
      ownerId: user.uid,
      title: clampStr(firstPickup.title, 120),
      dateLabel: clampStr(firstPickup.dateLabel, 40),
      dayShort: clampStr(firstPickup.dayShort, 10),
      dayNumber: clampStr(firstPickup.dayNumber, 4),
      timeWindow: clampStr(firstPickup.timeWindow, 40),
      address: clampStr(firstPickup.address, 200),
      zoneLabel: clampStr(firstPickup.zoneLabel, 100),
      status: 'Pending Crew Assignment',
      estimatedWeightKg: clampNum(firstPickup.estimatedWeightKg, 0, 500),
      recyclablesCount: clampNum(firstPickup.items.recyclables, 0, 50),
      ewasteCount: clampNum(firstPickup.items.ewaste, 0, 50),
      furnitureCount: clampNum(firstPickup.items.furniture, 0, 20),
      instructions: clampStr(firstPickup.instructions || '', 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Seed initial notifications
    for (const notif of INITIAL_NOTIFICATIONS) {
      batch.set(doc(db, 'users', user.uid, 'notifications', makeDocId('notif')), {
        userId: user.uid,
        title: clampStr(notif.title, 120),
        body: clampStr(notif.body, 300),
        icon: clampStr(notif.icon, 40),
        unread: notif.unread,
        targetScreen: notif.targetScreen || 'home',
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToUserData(
  uid: string,
  callbacks: {
    onProfile: (profile: CloudUserProfile) => void;
    onPrivateInfo: (info: CloudUserPrivateInfo) => void;
    onReports: (reports: WasteReport[]) => void;
    onPickups: (pickups: ScheduledPickup[]) => void;
    onNotifications: (notifications: NotificationItem[]) => void;
  },
  onListenerError: (err: Error) => void
): Unsubscribe {
  const unsubProfile = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        callbacks.onProfile({
          uid: d.uid,
          displayName: d.displayName,
          sectorId: d.sectorId,
          ecoPoints: d.ecoPoints,
          wasteDivertedKg: d.wasteDivertedKg,
          pickupsLogged: d.pickupsLogged,
          remainingQuota: d.remainingQuota,
          pickupReminders: Boolean(d.pickupReminders),
          crewEtaAlerts: Boolean(d.crewEtaAlerts),
        });
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      } catch (wrapped) {
        onListenerError(wrapped as Error);
      }
    }
  );

  const unsubPrivate = onSnapshot(
    doc(db, 'users', uid, 'private', 'info'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        callbacks.onPrivateInfo({
          uid: d.uid,
          email: d.email,
          homeAddress: d.homeAddress,
        });
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
      } catch (wrapped) {
        onListenerError(wrapped as Error);
      }
    }
  );

  const reportsQuery = query(
    collection(db, 'wasteReports'),
    where('authorId', '==', uid)
  );
  const unsubReports = onSnapshot(
    reportsQuery,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const sortMs =
            d.createdAt && typeof d.createdAt.toMillis === 'function'
              ? d.createdAt.toMillis()
              : Date.now();
          return {
            sortMs,
            item: {
              id: docSnap.id,
              reportCode: d.reportCode,
              category: d.category as WasteCategory,
              address: d.address,
              coordinates: d.coordinates,
              description: d.description,
              isUrgent: Boolean(d.isUrgent),
              photoUrl: d.photoUrl || ASSETS.wasteEvidence,
              status: d.status,
              priority: d.priority,
              timestampLabel: formatRelativeTime(d.createdAt),
              pointsAwarded: d.pointsAwarded,
            } as WasteReport,
          };
        })
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.item);
      callbacks.onReports(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'wasteReports');
      } catch (wrapped) {
        onListenerError(wrapped as Error);
      }
    }
  );

  const pickupsQuery = query(
    collection(db, 'scheduledPickups'),
    where('ownerId', '==', uid)
  );
  const unsubPickups = onSnapshot(
    pickupsQuery,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const sortMs =
            d.createdAt && typeof d.createdAt.toMillis === 'function'
              ? d.createdAt.toMillis()
              : Date.now();
          return {
            sortMs,
            item: {
              id: docSnap.id,
              pickupCode: d.pickupCode,
              title: d.title,
              dateLabel: d.dateLabel,
              dayShort: d.dayShort,
              dayNumber: d.dayNumber,
              timeWindow: d.timeWindow,
              address: d.address,
              zoneLabel: d.zoneLabel,
              status: d.status,
              estimatedWeightKg: d.estimatedWeightKg,
              items: {
                recyclables: d.recyclablesCount,
                ewaste: d.ewasteCount,
                furniture: d.furnitureCount,
              },
              instructions: d.instructions || undefined,
            } as ScheduledPickup,
          };
        })
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.item);
      callbacks.onPickups(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'scheduledPickups');
      } catch (wrapped) {
        onListenerError(wrapped as Error);
      }
    }
  );

  const notifsQuery = query(
    collection(db, 'users', uid, 'notifications'),
    where('userId', '==', uid)
  );
  const unsubNotifs = onSnapshot(
    notifsQuery,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const sortMs =
            d.createdAt && typeof d.createdAt.toMillis === 'function'
              ? d.createdAt.toMillis()
              : Date.now();
          return {
            sortMs,
            item: {
              id: docSnap.id,
              title: d.title,
              body: d.body,
              timeAgo: formatRelativeTime(d.createdAt),
              unread: Boolean(d.unread),
              icon: d.icon,
              targetScreen: (d.targetScreen as ScreenView) || 'home',
            } as NotificationItem,
          };
        })
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.item);
      callbacks.onNotifications(items);
    },
    (err) => {
      try {
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${uid}/notifications`
        );
      } catch (wrapped) {
        onListenerError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubProfile();
    unsubPrivate();
    unsubReports();
    unsubPickups();
    unsubNotifs();
  };
}

export async function createWasteReportInFirestore(
  uid: string,
  currentEcoPoints: number,
  draft: Omit<WasteReport, 'id' | 'reportCode' | 'status' | 'timestampLabel' | 'pointsAwarded'>
): Promise<WasteReport> {
  const docId = makeDocId('rep');
  const codeNum = 9800 + Math.floor(Math.random() * 190);
  const reportCode = `#EC-${codeNum}`;
  const status = draft.isUrgent ? 'Dispatched' : 'In Progress';

  // Ensure photoUrl never embeds large base64 data inside Firestore (1MB document rule)
  const safePhotoUrl =
    draft.photoUrl && draft.photoUrl.startsWith('/') && draft.photoUrl.length <= 500
      ? draft.photoUrl
      : ASSETS.wasteEvidence;

  const path = `wasteReports/${docId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'wasteReports', docId), {
      reportCode,
      authorId: uid,
      category: draft.category,
      address: clampStr(draft.address || 'Oakridge Sector 4', 200),
      coordinates: clampStr(draft.coordinates || '37.7749° N, 122.4194° W', 64),
      description: clampStr(draft.description || 'Reported waste incident', 300),
      isUrgent: Boolean(draft.isUrgent),
      photoUrl: safePhotoUrl,
      status,
      priority: draft.priority,
      pointsAwarded: 50,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', uid), {
      ecoPoints: clampNum(currentEcoPoints + 50, 0, 1000000),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'notifications', makeDocId('notif')), {
      userId: uid,
      title: clampStr(`Report Logged ${reportCode}`, 120),
      body: clampStr(`Sanitation crew notified for ${draft.address}.`, 300),
      icon: 'assignment_late',
      unread: true,
      targetScreen: 'reports',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    ...draft,
    id: docId,
    reportCode,
    status,
    timestampLabel: 'Just now',
    pointsAwarded: 50,
  };
}

export async function markWasteReportResolvedInFirestore(reportId: string): Promise<void> {
  const path = `wasteReports/${reportId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'wasteReports', reportId), {
      status: 'Resolved',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createScheduledPickupInFirestore(
  uid: string,
  metrics: {
    ecoPoints: number;
    wasteDivertedKg: number;
    pickupsLogged: number;
    remainingQuota: number;
  },
  draft: Omit<ScheduledPickup, 'id' | 'pickupCode' | 'status'>
): Promise<ScheduledPickup> {
  const docId = makeDocId('pk');
  const codeNum = 8850 + Math.floor(Math.random() * 140);
  const pickupCode = `#EP-${codeNum}`;
  const path = `scheduledPickups/${docId}`;

  const safeWeight = clampNum(draft.estimatedWeightKg, 0, 500);

  try {
    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      pickupCode,
      ownerId: uid,
      title: clampStr(draft.title || 'Special Pickup', 120),
      dateLabel: clampStr(draft.dateLabel, 40),
      dayShort: clampStr(draft.dayShort, 10),
      dayNumber: clampStr(draft.dayNumber, 4),
      timeWindow: clampStr(draft.timeWindow, 40),
      address: clampStr(draft.address, 200),
      zoneLabel: clampStr(draft.zoneLabel, 100),
      status: 'Pending Crew Assignment',
      estimatedWeightKg: safeWeight,
      recyclablesCount: clampNum(draft.items.recyclables, 0, 50),
      ewasteCount: clampNum(draft.items.ewaste, 0, 50),
      furnitureCount: clampNum(draft.items.furniture, 0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (draft.instructions) {
      payload.instructions = clampStr(draft.instructions, 300);
    }

    batch.set(doc(db, 'scheduledPickups', docId), payload);

    batch.update(doc(db, 'users', uid), {
      pickupsLogged: clampNum(metrics.pickupsLogged + 1, 0, 100000),
      wasteDivertedKg: clampNum(metrics.wasteDivertedKg + safeWeight, 0, 100000),
      ecoPoints: clampNum(metrics.ecoPoints + 35, 0, 1000000),
      remainingQuota: clampNum(metrics.remainingQuota - 1, 0, 4),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'notifications', makeDocId('notif')), {
      userId: uid,
      title: clampStr(`Pickup Scheduled ${pickupCode}`, 120),
      body: clampStr(`Confirmed for ${draft.dateLabel} (${draft.timeWindow}).`, 300),
      icon: 'local_shipping',
      unread: true,
      targetScreen: 'pickups',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    ...draft,
    id: docId,
    pickupCode,
    status: 'Pending Crew Assignment',
  };
}

export async function cancelScheduledPickupInFirestore(
  uid: string,
  pickupId: string,
  currentQuota: number
): Promise<void> {
  const path = `scheduledPickups/${pickupId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'scheduledPickups', pickupId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      remainingQuota: clampNum(currentQuota + 1, 0, 4),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rescheduleScheduledPickupInFirestore(
  pickupId: string,
  dateLabel: string,
  dayShort: string,
  dayNumber: string,
  timeWindow: string
): Promise<void> {
  const path = `scheduledPickups/${pickupId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'scheduledPickups', pickupId), {
      dateLabel: clampStr(dateLabel, 40),
      dayShort: clampStr(dayShort, 10),
      dayNumber: clampStr(dayNumber, 4),
      timeWindow: clampStr(timeWindow, 40),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserSectorInFirestore(
  uid: string,
  sectorId: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      sectorId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferencesInFirestore(
  uid: string,
  prefs: { pickupReminders?: boolean; crewEtaAlerts?: boolean }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      ...prefs,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateHomeAddressInFirestore(
  uid: string,
  email: string,
  homeAddress: string
): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'private', 'info'), {
      homeAddress: clampStr(homeAddress, 200),
      email: clampStr(email, 160),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotificationReadInFirestore(
  uid: string,
  notifId: string
): Promise<void> {
  const path = `users/${uid}/notifications/${notifId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'notifications', notifId), {
      unread: false,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsReadInFirestore(
  uid: string,
  unreadIds: string[]
): Promise<void> {
  if (unreadIds.length === 0) return;
  const path = `users/${uid}/notifications`;
  try {
    const batch = writeBatch(db);
    for (const id of unreadIds) {
      batch.update(doc(db, 'users', uid, 'notifications', id), {
        unread: false,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
