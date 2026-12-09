/**
 * How local data and the account's data are combined when someone signs in.
 * Pure functions, so each rule is easy to test.
 */

/**
 * Joins two lists of items by `id`, for the first sign-in on a browser:
 * the account's items come first, in their order; an id on both sides keeps
 * the account's version; items only in this browser are appended.
 */
export function mergeById<T extends { id: string }>(local: readonly T[], remote: readonly T[]): T[] {
  const remoteIds = new Set(remote.map((item) => item.id));
  return [...remote, ...local.filter((item) => !remoteIds.has(item.id))];
}

/**
 * Picks the value to keep for one synced field.
 * - The account has no value yet: keep the local one (it will be uploaded).
 * - The browser was already synced with this account: the account's value is
 *   the latest one, so it replaces the local one (and deletions made on
 *   another device stay deleted).
 * - First sign-in on this browser: `combine` decides (lists are joined,
 *   single values take the account's).
 */
export function resolveField<T>(
  local: T,
  remote: T | null,
  returning: boolean,
  combine: (local: T, remote: T) => T,
): T {
  if (remote === null) return local;
  return returning ? remote : combine(local, remote);
}

/** Same JSON content (the data synced here is plain JSON). */
export function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
