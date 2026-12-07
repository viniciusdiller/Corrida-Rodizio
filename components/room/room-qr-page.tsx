"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, Copy, ExternalLink, QrCode } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildRoomInviteUrl } from "@/lib/utils/room-invite";

type RoomQrPageProps = {
  roomCode: string;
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

export function RoomQrPage({ roomCode }: RoomQrPageProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const ui = copy[language] ?? copy.pt;
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const [origin, setOrigin] = useState("");
  const roomHref = `/sala/${roomCode.toUpperCase()}`;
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
    void QRCode.toDataURL(inviteUrl, {
      width: 720,
      margin: 4,
      color: {
        dark: "#2b1206",
        light: "#fff7ed",
      },
    }).then((dataUrl: string) => {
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
    const targetUrl = inviteUrl || roomHref;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <main className="min-h-screen bg-background bg-[radial-gradient(circle_at_top,rgba(251,146,60,0.18),transparent_32%)] px-4 py-6 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            className="rounded-2xl"
            onClick={() => router.push(roomHref)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {ui.back}
          </Button>

          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/60 bg-orange-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-orange-900">
            <QrCode className="h-3.5 w-3.5" />
            {ui.eyebrow}
          </div>
        </div>

        <Card className="overflow-hidden rounded-[32px] border-orange-200/70 bg-[linear-gradient(180deg,#fff8f1,#fff2e2)] shadow-[0_24px_80px_rgba(120,53,15,0.16)]">
          <div className="grid min-w-0 gap-6 p-4 sm:p-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-8 md:p-8">
            <div className="order-1 flex min-w-0 items-center justify-center md:order-2">
              <div className="w-full max-w-[360px] rounded-[28px] border border-orange-200 bg-white p-3 sm:p-5 shadow-[0_20px_50px_rgba(120,53,15,0.12)]">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`${ui.title}: ${roomCode.toUpperCase()}`}
                    className="aspect-square w-full rounded-[18px]"
                  />
                ) : (
                  <div className="flex aspect-square w-full items-center justify-center rounded-[18px] bg-orange-50 text-sm font-semibold text-orange-800">
                    QR...
                  </div>
                )}
              </div>
            </div>

            <div className="order-2 min-w-0 space-y-4 md:order-1">
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-orange-700">
                  {ui.eyebrow}
                </p>
                <h1 className="text-3xl font-black tracking-tight text-orange-950 sm:text-4xl">
                  {ui.title}
                </h1>
                <p className="max-w-xl text-sm leading-6 text-orange-950/72">
                  {ui.body}
                </p>
              </div>

              <div className="rounded-[28px] border border-orange-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-orange-700">
                  {ui.room}
                </p>
                <p className="mt-2 font-mono text-3xl font-black tracking-[0.18em] text-orange-950">
                  {roomCode.toUpperCase()}
                </p>
                {inviteUrl && <p className="mt-3 break-all text-sm text-orange-950/80 select-all">{inviteUrl}</p>}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button onClick={handleCopy} disabled={!inviteUrl} className="rounded-2xl font-bold">
                  <Copy className="mr-2 h-4 w-4" />
                  {copyStatus === "copied" ? ui.copied : ui.copy}
                </Button>
                <Button
                  variant="outline"
                  className="rounded-2xl font-bold"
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
