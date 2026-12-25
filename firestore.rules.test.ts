/**
 * Security test specification for Daily Kharcha Firestore Rules.
 * Covers all Dirty Dozen attack payloads documented in security_spec.md.
 * Run against Firebase Emulator Suite when installed locally.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Cross-user transaction read', path: '/users/userA/transactions/tx1', actor: 'userB', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Admin snooping private user transactions', path: '/users/userA/transactions', actor: 'admin', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow field injection on create', path: '/users/userA/transactions/tx2', actor: 'userA', op: 'create', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Owner spoofing on create', path: '/users/userA/transactions/tx3', actor: 'userA', op: 'create', payload: { ownerId: 'userB' }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'ID poisoning with invalid chars', path: '/users/userA/transactions/invalid$id!', actor: 'userA', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Value poisoning negative amount', path: '/users/userA/transactions/tx1', actor: 'userA', op: 'update', payload: { amount: -500 }, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Unverified admin email spoof', path: '/announcements/ann1', actor: 'unverifiedAdminEmail', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Self-role elevation in /admins', path: '/admins/userA', actor: 'userA', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client timestamp forgery', path: '/users/userA/transactions/tx4', actor: 'userA', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable ownerId mutation', path: '/users/userA/transactions/tx1', actor: 'userA', op: 'update', payload: { ownerId: 'userB' }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Family outsider expense write', path: '/familyGroups/grp1/expenses/exp1', actor: 'outsider', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Audit log tampering', path: '/auditLogs/log1', actor: 'admin', op: 'delete', expected: 'PERMISSION_DENIED' },
];
