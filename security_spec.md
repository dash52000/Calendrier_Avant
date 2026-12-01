# Security Specification — L'Avent en Famille

## 1. Data Invariants
1. Every document in `/profile_progress/{progressId}` MUST have a valid `{progressId}` matching `^[a-zA-Z0-9_\-]+$` (max 128 chars) and strictly equal to `calendarId + '__' + profileId`.
2. Every document MUST contain the required keys (`calendarId`, `profileId`, `openedDays`, `redeemedVouchers`, `reactions`, `notes`, `createdAt`, `updatedAt`) and may optionally contain `completedGames`, with no shadow/ghost fields.
3. `calendarId` and `profileId` are immutable after creation.
4. `createdAt` MUST equal `request.time` on creation and remain immutable on update; `updatedAt` MUST equal `request.time` on both creation and update.
5. `openedDays` is strictly bounded to `<= 24` items, and when non-empty its first element must be an `int` between `1` and `24`.
6. `redeemedVouchers`, `reactions`, `notes`, and `completedGames` are maps strictly bounded to `<= 24` keys each, and only allowed keys `'1'..'24'` may appear.
7. List queries are disallowed (`allow list` absent); all reads use direct composite document IDs (`calendarId__profileId`), and all unknown paths (`/{document=**}`) are denied by default.
8. Direct deletion of progress documents is denied; resets update the existing validated fields (`openedDays`, `redeemedVouchers`, `reactions`, `notes`, `completedGames`, `updatedAt`) while preserving immutable fields.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Oversized Document ID**: Writing to `/profile_progress/${'a'.repeat(300)}` -> rejected by `isValidId(progressId)`.
2. **Mismatched Composite ID**: Writing `{ calendarId: 'calA', profileId: 'prof1', ... }` to `/profile_progress/calB__prof1` -> rejected by `progressId == incoming().calendarId + '__' + incoming().profileId`.
3. **Ghost / Shadow Field Injection**: Including `{ isAdmin: true }` on create or update -> rejected by `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.
4. **Missing Required Field**: Creating a doc without `notes` or `createdAt` -> rejected by `keys().hasAll(...)`.
5. **Client-Spoofed Timestamp**: Setting `createdAt` or `updatedAt` to a past/future Date instead of `request.time` -> rejected by `== request.time`.
6. **Mutating Immutable Fields**: Changing `calendarId`, `profileId`, or `createdAt` on update -> rejected by immutability checks and `affectedKeys().hasOnly(...)`.
7. **Unbounded Array Exhaustion**: Sending `openedDays` with 25 or 1000 items -> rejected by `data.openedDays.size() <= 24`.
8. **Invalid Day Type in Array**: Sending `openedDays: ["1"]` or `[99]` -> rejected by `int` & range `[1, 24]` check.
9. **Oversized Map Keys / Injection**: Adding key `'99'` or `'__proto__'` to `notes` or `reactions` -> rejected by `keys().hasOnly(...)` on map keys `'1'..'24'`.
10. **Map Type Poisoning**: Sending `notes: "hello"` instead of a `map` -> rejected by `data.notes is map`.
11. **Wildcard Collection Access**: Reading or writing `/admins/hacker` or `/users/123` -> rejected by global catch-all `match /{document=**} { allow read, write: if false; }`.
12. **Document Deletion**: Attempting `deleteDoc` on `/profile_progress/demo__demo-lea` -> rejected (no `allow delete` rule).
