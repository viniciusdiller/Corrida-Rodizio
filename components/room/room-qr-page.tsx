"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, Copy, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildRoomInvitePath, buildRoomInviteUrl } from "@/lib/utils/room-invite";

type RoomQrPageProps = {
  roomCode: string;
  isSpectator: boolean;
};

const copy = {
  pt: {
    eyebrow: "Entrada por QR",
    title: "Escaneie para entrar na sala",
    body: "Abra a camera do celular, leia o QR code e entre direto na corrida.",
    room: "Sala",
    back: "Voltar para a sala",
    copy: "Copiar link",
    copied: "Link copiado",
    copyError: "Não foi possível copiar. Copie o endereço exibido.",
    open: "Abrir link",
  },
  en: {
    eyebrow: "QR entry",
    title: "Scan to join the room",
    body: "Open your phone camera, scan the QR code, and jump straight into the race.",
    room: "Room",
    back: "Back to room",
    copy: "Copy link",
    copied: "Link copied",
    copyError: "Could not copy. Copy the displayed address.",
    open: "Open link",
  },
  es: {
    eyebrow: "Entrada por QR",
    title: "Escanea para entrar en la sala",
    body: "Abre la camara del celular, escanea el codigo QR y entra directo en la carrera.",
    room: "Sala",
    back: "Volver a la sala",
    copy: "Copiar enlace",
    copied: "Enlace copiado",
    copyError: "No se pudo copiar. Copia la dirección que aparece.",
    open: "Abrir enlace",
  },
  fr: {
    eyebrow: "Entree QR",
    title: "Scannez pour rejoindre la salle",
    body: "Ouvrez la camera du telephone, scannez le QR code et entrez directement dans la course.",
    room: "Salle",
    back: "Retour a la salle",
    copy: "Copier le lien",
    copied: "Lien copie",
    copyError: "Impossible de copier. Copiez l’adresse affichée.",
    open: "Ouvrir le lien",
  },
} as const;

export function createRoomInviteQr(inviteUrl: string, width = 720): Promise<string> {
  return QRCode.toDataURL(inviteUrl, {
    width,
    margin: 4,
    color: { dark: "#2b1206", light: "#fff7ed" },
  });
}

export function RoomQrPage({ roomCode, isSpectator }: RoomQrPageProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const ui = copy[language] ?? copy.pt;
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const [origin, setOrigin] = useState("");
  const invitePath = buildRoomInvitePath(roomCode, language);
  const roomHref = isSpectator ? `${invitePath}&spectator=1` : invitePath;
  const inviteUrl = origin ? buildRoomInviteUrl(origin, roomCode, language) : "";

  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (copyStatus !== "copied") return;
    const timeout = window.setTimeout(() => setCopyStatus("idle"), 1600);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  useEffect(() => {
    if (!inviteUrl) return;

    let cancelled = false;
    void createRoomInviteQr(inviteUrl).then((dataUrl: string) => {
      if (!cancelled) {
        setQrDataUrl(dataUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [inviteUrl]);

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  };

  const handleOpenInvite = () => {
    const targetUrl = inviteUrl || buildRoomInviteUrl(window.location.origin, roomCode, language);
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <main className="motion-screen min-h-screen px-4 py-6 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={() => router.replace(roomHref)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {ui.back}
          </Button>

        </div>

        <Card className="overflow-hidden py-0">
          <div className="grid min-w-0 gap-6 p-4 sm:p-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-8 md:p-8">
            <div className="order-1 flex min-w-0 items-center justify-center md:order-2">
              <div className="w-full max-w-[360px] rounded-2xl border border-border bg-white p-3 sm:p-5">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`${ui.title}: ${roomCode.toUpperCase()}`}
                    className="aspect-square w-full rounded-lg"
                  />
                ) : (
                  <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-neutral-100 text-sm font-semibold text-neutral-700">
                    QR...
                  </div>
                )}
              </div>
            </div>

            <div className="order-2 min-w-0 space-y-4 md:order-1">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-primary">
                  {ui.eyebrow}
                </p>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {ui.title}
                </h1>
                <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                  {ui.body}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.room}
                </p>
                <p className="mt-2 font-mono text-3xl font-semibold tracking-wider">
                  {roomCode.toUpperCase()}
                </p>
                {inviteUrl && <p className="mt-3 break-all text-sm text-muted-foreground select-all">{inviteUrl}</p>}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button onClick={handleCopy} disabled={!inviteUrl} className="min-h-11">
                  <Copy className="mr-2 h-4 w-4" />
                  {copyStatus === "copied" ? ui.copied : ui.copy}
                </Button>
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={handleOpenInvite}
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  {ui.open}
                </Button>
              </div>
            </div>
          </div>
        </Card>
        <span className={copyStatus === "error" ? "text-sm text-destructive" : "sr-only"} role="status">
          {copyStatus === "error" ? ui.copyError : copyStatus === "copied" ? ui.copied : ""}
        </span>
      </div>
    </main>
  );
}
