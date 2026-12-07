export function normalizeInviteLanguage(language?: string | null) {
  if (!language) return "pt";
  const normalized = language.toLowerCase();
  if (normalized.startsWith("en")) return "en";
  if (normalized.startsWith("es")) return "es";
  if (normalized.startsWith("fr")) return "fr";
  return "pt";
}

export function buildRoomInvitePath(roomCode: string, language?: string | null) {
  const params = new URLSearchParams({
    lang: normalizeInviteLanguage(language),
  });
  return `/sala/${roomCode.toUpperCase()}?${params.toString()}`;
}

export function buildRoomInviteUrl(
  origin: string,
  roomCode: string,
  language?: string | null,
) {
  const url = new URL(buildRoomInvitePath(roomCode, language), origin);
  url.searchParams.set("invite", "1");
  return url.toString();
}

export function buildRoomQrPagePath(
  roomCode: string,
  language?: string | null,
  isSpectator = false,
) {
  const params = new URLSearchParams({
    lang: normalizeInviteLanguage(language),
  });
  if (isSpectator) params.set("spectator", "1");
  return `/sala/${roomCode.toUpperCase()}/qr?${params.toString()}`;
}

export function parseRoomCode(value: string) {
  const input = value.trim();
  if (/^[a-z0-9]{5}$/i.test(input)) return input.toUpperCase();
  if (!input.startsWith("/") && !/^https?:\/\//i.test(input)) return null;

  try {
    const { pathname } = new URL(input, "https://rodiziorace.mechama.eu");
    return pathname.match(/^\/sala\/([a-z0-9]{5})(?:\/qr)?\/?$/i)?.[1]?.toUpperCase() ?? null;
  } catch {
    return null;
  }
}
