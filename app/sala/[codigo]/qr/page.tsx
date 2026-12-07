import { RoomQrPage } from "@/components/room/room-qr-page";

interface RoomQrRouteProps {
  params: Promise<{ codigo?: string }>;
  searchParams: Promise<{ spectator?: string | string[] }>;
}

export default async function RoomQrRoute({ params, searchParams }: RoomQrRouteProps) {
  const [resolvedParams, query] = await Promise.all([params, searchParams]);
  const roomCode = resolvedParams?.codigo ? String(resolvedParams.codigo) : "";

  return <RoomQrPage roomCode={roomCode} isSpectator={query.spectator === "1"} />;
}
