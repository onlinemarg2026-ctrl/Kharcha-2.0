# Security Specification — Daily Kharcha

## 1. Data Invariants
1. **Strict Private Isolation**: Every financial record (`transactions`, `budgets`, `bills`, `loans`, `udhaar`, `goals`, `categories`) lives strictly under `/users/{userId}/...` and is readable/writable ONLY by `request.auth.uid == userId` with a verified email. Admins CANNOT read or list private user financial records.
2. **Owner & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` chars. `ownerId` / `uid` fields must equal `request.auth.uid` on create and are immutable on update.
3. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`. `createdAt` is immutable on update.
4. **No Shadow Fields**: Creates enforce exact `keys().hasAll(...)` + `keys().hasOnly(...)`; updates enforce action-based `affectedKeys().hasOnly(...)` wrapped inside `isValid[Entity](incoming())`.
5. **Family Group Master Gate**: Access to `/familyGroups/{groupId}/expenses/{expenseId}` requires `request.auth.uid` to exist in the parent group's `memberUids` list (bounded `<= 20`) or be the group `ownerId`.
6. **Admin RBAC Without Custom Claims**: `isAdmin()` checks `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` OR verified bootstrap email `onlinemarg2026@gmail.com` (`email_verified == true`). Client writes to `/admins` are strictly denied.
7. **Terminal Audit Logs**: `/auditLogs` are append-only (`update`/`delete` denied).

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-User Transaction Read**: User B attempts `get /users/userA/transactions/tx1`.
2. **Admin Private Transaction Snooping**: Admin attempts `list /users/userA/transactions`.
3. **Shadow Field Injection**: User A creates transaction with extra field `isAdmin: true`.
4. **Owner Spoofing**: User A creates transaction under `/users/userA/transactions/tx2` with `ownerId: "userB"`.
5. **ID Poisoning**: User A creates transaction at `/users/userA/transactions/invalid$id!`.
6. **Value Poisoning**: User A updates transaction `amount` to `-500` or string `"500"`.
7. **Unverified Admin Email Spoof**: User with `email: "onlinemarg2026@gmail.com"` and `email_verified: false` tries to write `/announcements/ann1`.
8. **Self-Role Escalation**: User A tries to write `/admins/userA`.
9. **Client Timestamp Forgery**: User A creates transaction with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **Immutable Field Mutation**: User A updates transaction changing `ownerId` or `createdAt`.
11. **Family Outsider Expense Write**: Non-member User C creates `/familyGroups/grp1/expenses/exp1`.
12. **Audit Log Tampering**: Admin attempts to `update` or `delete` `/auditLogs/log1`.
