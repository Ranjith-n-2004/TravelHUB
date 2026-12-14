# TravelHub Firestore Security Specification

## 1. Data Invariants
1. **Identity & Privilege Separation**: Users cannot self-assign `role: 'admin'` or create `/admins/{uid}` documents unless their verified Google Auth email matches the bootstrapped platform administrator (`ranjithgowda7114@gmail.com` with `email_verified == true`).
2. **PII Isolation**: User profiles (`/users/{userId}`), private agency compliance documents (`/agencies/{agencyId}/private/{docId}`), bookings (`/bookings/{bookingId}`), SOS events (`/sos_requests/{sosId}`), and support tickets (`/support_tickets/{ticketId}`) are never readable by unrelated users.
3. **Approval & Verification Gates**: Only administrators can set `agencies.verificationStatus` to `Approved` or `contactVerified` to `true`, or change `trips.approvalStatus` to `Approved`/`Removed`. Operators can only create trips for agencies they own (`ownerUid == request.auth.uid`).
4. **SOS Trip-Status Gate**: An SOS request in `/sos_requests/{sosId}` can ONLY be created when the linked trip document in `/trips/{tripId}` has `tripStatus == 'Started'` and the linked booking belongs to the requesting traveller (`travellerUid == request.auth.uid`).
5. **Temporal Integrity & Immutability**: All `createdAt` and `updatedAt` timestamps must match `request.time` (`serverTimestamp()`), and immutable ownership keys (`ownerUid`, `travellerUid`, `agencyId`, `createdAt`) cannot be mutated on update.
6. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly`), string `.size()` bounds, regex ID validation (`isValidId`), and bounded array lengths.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Unprivileged user attempts `POST /users/{uid}` with `role: 'admin'` or writes `/admins/{uid}`.
2. **Shadow Field Injection on Agency**: Operator attempts `update` on `/agencies/{agencyId}` injecting `verificationStatus: 'Approved'` or `contactVerified: true`.
3. **Pre-Start SOS Activation**: Traveller attempts `create` on `/sos_requests/{sosId}` while referenced trip has `tripStatus: 'Upcoming'` or `'Completed'`.
4. **Cross-User Booking Snooping**: User A attempts `get` or `list` on `/bookings` belonging to User B without matching `travellerUid` or `agencyOwnerUid`.
5. **Unverified Email Spoof**: User with `email_verified: false` attempts write operation on `/bookings` or `/admins`.
6. **ID Poisoning**: Client attempts to create `/trips/{tripId}` with a 500-character or invalid-character `tripId` (failing `isValidId`).
7. **1MB String Exhaustion**: Client attempts to write a 20KB `title` or `description` into `/trips` or `/support_tickets`.
8. **Orphaned Booking Creation**: Traveller attempts to create `/bookings/{bookingId}` referencing a non-existent `tripId`.
9. **Immutable Timestamp Tampering**: Client attempts to create `/bookings/{bookingId}` with a backdated `createdAt` instead of `request.time`.
10. **Other Agency Trip Hijack**: Operator A attempts `create` or `update` on `/trips/{tripId}` with `agencyId` owned by Operator B.
11. **Terminal Booking Mutation**: Traveller attempts to revert a `Refunded` booking back to `Confirmed` via client update.
12. **Blanket List Scraping**: Unauthenticated or non-admin user attempts `list` on `/users` or `/emergency_audit_logs`.
