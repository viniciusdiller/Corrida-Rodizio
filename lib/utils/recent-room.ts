import { parseRoomCode } from "@/lib/utils/room-invite";

type RecentRoom = { code: string; spectator: boolean };

const storageKey = (loginCode: string | null) =>
  loginCode
    ? `rodizio-race:recent-room:account:${loginCode.trim().toUpperCase()}`
    : "rodizio-race:recent-room:guest";

export function getRecentRoom(loginCode: string | null): RecentRoom | null {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey(loginCode)) ?? "null");
    if (typeof stored?.code !== "string" || typeof stored.spectator !== "boolean") return null;
    const code = parseRoomCode(stored.code);
    return code ? { code, spectator: stored.spectator } : null;
  } catch {
    return null;
  }
}

export function rememberRoom(loginCode: string | null, room: RecentRoom) {
  try {
    localStorage.setItem(storageKey(loginCode), JSON.stringify(room));
  } catch {
    // A race still works if browser storage is restricted.
  }
}
