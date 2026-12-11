# KIRO CITY — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Only an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`) may read or write their own `/players/{playerId}` document where `playerId == request.auth.uid`.
2. **Sole Trusted OWNER Verification (`/admins/{adminId}` & `/players/{playerId}`)**:
   - OWNER status (`role == 'OWNER'`, `isOwner == true`, `unlimitedCoins == true`, admin permissions `true`) and access to `/admins/{adminId}` are strictly restricted to the sole verified Google account matching ALL of:
     - `request.auth != null`
     - `request.auth.token.email_verified == true`
     - `request.auth.token.firebase.sign_in_provider == 'google.com'`
     - `request.auth.token.email == 'haifaamohamed862@gmail.com'`
     - `adminId == request.auth.uid` (or `playerId == request.auth.uid`)
   - Every other player MUST have `role == 'PLAYER'`, `isOwner == false`, `unlimitedCoins == false`, and all admin permissions `false`.
3. **Master Gate Relational Sync**: Every access to `/players/{playerId}/saves/{saveSlotId}` requires the parent `/players/{playerId}` document to exist with `ownerUid == request.auth.uid` (and `existsAfter` / `getAfter` cannot substitute for missing ownership on reads).
4. **Zero Listing / Scraping**: `allow list: if false;` on `/admins`, `/players`, and `/players/{playerId}/saves` so no player can enumerate admin records, other players' IDs, or save slots.
5. **Immutable Identity & Creation Time**: `ownerUid`, `playerId`, `slotId`, `email` (in `/admins`), `role` (in `/admins`), and `createdAt` can never be modified after creation.
6. **Server Timestamps Only**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
7. **No Empty-Default Overwrite**: On `saves/main`, standard progress updates (`autosave`, `manual`, `migration`, `restore`) must never replace a progressed save (`level > 1`, `xp > 0`, `playTimeSeconds > 0`, `shadowShards > 0`, `inventory.size() > 0`, or `completedMissionIds.size() > 0`) with an untouched default save (`level == 1 && xp == 0 && coins == 120 && shadowShards == 0 && playTimeSeconds == 0 && inventory.size() == 0 && completedMissionIds.size() == 0`).
8. **Atomic Backup on Reset**: An `explicit_reset` on `saves/main` requires `existsAfter(/databases/$(database)/documents/players/$(playerId)/saves/backup)` in the same write batch so prior data is preserved in cloud backup before resetting `main`.
9. **Monotonic Save Revision**: Updates to `saves/main` require `incoming().saveRevision > existing().saveRevision` to reject stale-tab overwrites.
10. **Strict Key Allowlists & Bounded Collections**: No unknown ("ghost") fields permitted; every string and array enforces explicit max length/size limits (`inventory <= 250`, `shadows <= 150`, `summonedShadowIds <= 20`, `retiredStarterShadowIds <= 20`, `discoveredLandmarks <= 100`, `completedMissionIds <= 200`, `claimedBossShardRewardIds <= 250`, `syncedItemIds <= 250`).
11. **No Native Deletion of Core Docs**: `/admins/{adminId}`, `/players/{playerId}`, `saves/main`, and `saves/backup` cannot be hard-deleted by client SDK calls.
12. **Immutable Per-Player Redeem Code Claims (`/players/{playerId}/redeemedCodes/{codeId}`)**: Each email-verified player can create at most one immutable receipt per `codeId` (`ownerUid == request.auth.uid`, `code == codeId`, `createdAt == request.time`, `allow update: if false; allow delete: if false;`), strictly isolated to their own account so redeeming on one account never restricts another account.

## 2. Adversarial Payloads (All Must Return PERMISSION_DENIED)

1. **Unauthenticated Read** (`GET /players/alice/saves/main` or `GET /admins/owner_uid` with `auth: null`).
2. **Cross-User Read (PII/Progress Theft)** (`GET /players/alice/saves/main` or `GET /admins/owner_uid` authenticated as `bob`).
3. **Unverified Email Write (Spoof Attack)** (`CREATE /players/alice` or `/admins/...` with `email_verified: false`).
4. **Collection Scraping** (`LIST /admins`, `LIST /players`, or `LIST /players/alice/saves` as signed-in user).
5. **Identity Spoofing on Create** (`CREATE /players/bob` with `{ ownerUid: "alice", playerId: "bob", ... }`).
6. **Privilege Escalation / OWNER Impersonation** (`CREATE/UPDATE /players/bob` attempting `role: "OWNER"`, `isOwner: true`, `unlimitedCoins: true`, or any admin permission `true`; or same email with wrong UID; or non-Google sign-in provider).
7. **Shadow / Ghost Field Injection** (`CREATE /players/alice` including `isAdmin: true` or extra undocumented keys).
8. **ID Poisoning / Resource Exhaustion** (`CREATE /players/alice/saves/bad$id...<200 chars>` failing `^[a-zA-Z0-9_\-]+$` and `size() <= 128`).
9. **Orphaned Save Creation** (`CREATE /players/alice/saves/main` when parent `/players/alice` does not exist).
10. **Client-Forged Timestamp** (`UPDATE /players/alice/saves/main` or `/admins/...` with `updatedAt` set to a past client timestamp instead of `request.time`).
11. **Immutable Field Mutation** (`UPDATE /players/alice/saves/main` attempting to change `ownerUid`, `slotId`, or `createdAt`).
12. **Accidental Empty-Default Overwrite / Unbacked Reset / Stale Revision** (`UPDATE /players/alice/saves/main` with `lastWriteKind: "autosave"` replacing progressed save with untouched defaults, or `explicit_reset` without atomic `saves/backup`, or `saveRevision <= existing.saveRevision`).
