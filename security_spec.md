# EcoTrack Firestore Security Specification

## 1. Data Invariants
1. **Verified Identity Ownership**: Every user profile (`/users/{userId}`), PII record (`/users/{userId}/private/{docId}`), notification (`/users/{userId}/notifications/{notificationId}`), waste report (`/wasteReports/{reportId}`), and scheduled pickup (`/scheduledPickups/{pickupId}`) is strictly bound to an authenticated, email-verified user (`request.auth.uid`) matching the owner field (`uid`, `userId`, `authorId`, or `ownerId`).
2. **PII Isolation**: Resident email and curbside home address are stored exclusively in `/users/{userId}/private/info` and are readable/writable only by `userId == request.auth.uid` (never exposed via `list` or cross-user `get`).
3. **Master Gate on Subcollections**: Access to `/users/{userId}/private/{docId}` and `/users/{userId}/notifications/{notificationId}` verifies both `request.auth.uid == userId` and existence of the parent `/users/{userId}` document.
4. **Server-Enforced Timestamps & Immutability**: `createdAt` and `updatedAt` must equal `request.time`. Ownership fields (`uid`, `authorId`, `ownerId`, `userId`) and `createdAt` are immutable after creation.
5. **Terminal State Locking**: Once a `WasteReport` reaches `status == 'Resolved'` or a `ScheduledPickup` reaches `status == 'Cancelled'`, non-admin users cannot modify the record further.
6. **Strict Schema & Bounds**: All IDs match `^[a-zA-Z0-9_\-]+$` (`size() <= 128`), all strings enforce explicit `.size()` upper/lower bounds, and all creates/updates enforce strict key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write**: Creating `/wasteReports/rep-1` with `request.auth == null`.
2. **Unverified Email Spoof**: Creating `/wasteReports/rep-2` where `request.auth.token.email == 'spurushothaman95@gmail.com'` but `request.auth.token.email_verified == false`.
3. **Identity Spoofing on Create**: Creating `/wasteReports/rep-3` with `authorId: 'victim_uid'` while signed in as `attacker_uid`.
4. **Shadow / Ghost Field Injection**: Creating `/wasteReports/rep-4` with all valid fields plus an extra `isAdminOverride: true` field.
5. **Oversized String / Resource Poisoning**: Creating `/wasteReports/rep-5` with `description` exceeding `300` characters or a malformed 200-char document ID `rep..//bad`.
6. **Client-Forged Timestamp**: Creating `/scheduledPickups/pk-1` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time`.
7. **Cross-User PII Read**: Signed in as `userB`, attempting `get` on `/users/userA/private/info`.
8. **Blanket List Scraping**: Attempting `list` on `/wasteReports` without constraining `where('authorId', '==', request.auth.uid)`.
9. **Owner Reassignment on Update**: Updating `/scheduledPickups/pk-1` to change `ownerId` from `userA` to `userB`.
10. **Terminal State Bypass**: Updating a `WasteReport` whose existing `status == 'Resolved'` back to `'In Progress'` as a regular resident.
11. **Unbounded Quota / Negative Count Tampering**: Updating `/users/userA` with `remainingQuota: 999` or creating `/scheduledPickups/pk-2` with `recyclablesCount: -5`.
12. **Orphaned Notification Subcollection Write**: Writing `/users/userA/notifications/n-1` when parent `/users/userA` does not exist or `userId` does not match `request.auth.uid`.
