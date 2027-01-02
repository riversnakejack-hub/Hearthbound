/** Saves live in the browser, and a browser short of space may clear them. This asks it not to, and remembers the last backup. */
const KEY = 'hearthbound.backup.v1';
const DAY_MS = 86_400_000;
/** After this long without a backup, the pause menu suggests one. */
export const BACKUP_AFTER_DAYS = 14;

/** Chrome and Edge decide quietly. Firefox asks the player, so there it waits until they save something themselves. */
export function askBrowserToKeepSaves(byPlayer = false): void {
  if (!navigator.storage?.persist || (!byPlayer && !('userAgentData' in navigator))) return;
  navigator.storage.persist().catch(() => undefined);
}

export function noteBackup(nowMs = Date.now()): void {
  try {
    localStorage.setItem(KEY, String(nowMs));
  } catch {
    // Without storage there is nothing to back up either
  }
}

export function readLastBackup(): number | null {
  try {
    const at = Number(localStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}

/** What the pause menu says about it. `isDue` once it has been a while and there is something to lose. */
export function describeBackup(lastMs: number | null, nowMs: number, heroLevel: number): { text: string; isDue: boolean } {
  const days = lastMs === null ? null : Math.max(0, Math.floor((nowMs - lastMs) / DAY_MS));
  const isDue = heroLevel >= 5 && (days === null || days >= BACKUP_AFTER_DAYS);
  const when = days === null ? 'No backup on this computer yet' : days === 0 ? 'Last backup: today' : `Last backup: ${days} ${days === 1 ? 'day' : 'days'} ago`;
  return { text: isDue ? `${when}. Your saves live in this browser only, so a file of your own is good to have.` : `${when}.`, isDue };
}
