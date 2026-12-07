import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Hash, Loader2, Swords } from "lucide-react";
import { parseRoomCode } from "@/lib/utils/room-invite";
import { useLanguage } from "@/contexts/language-context";

interface JoinRaceFormProps {
  playerName: string;
  setPlayerName: (val: string) => void;
  roomCode: string;
  setRoomCode: (val: string) => void;
  loading: boolean;
  joinError: string | null;
  onEdit: () => void;
  isSpectator: boolean;
  setIsSpectator: (val: boolean) => void;
  onJoin: () => void;
  onBack: () => void;
}

export function JoinRaceForm({
  playerName,
  setPlayerName,
  roomCode,
  setRoomCode,
  loading,
  joinError,
  onEdit,
  isSpectator,
  setIsSpectator,
  onJoin,
  onBack,
}: JoinRaceFormProps) {
  const { t } = useLanguage();
  // Estado para controlar o checkbox
  const [agreed, setAgreed] = useState(false);
  const hasName = isSpectator || !!playerName.trim();

  const [checkedCode, setCheckedCode] = useState(false);
  const parsedCode = parseRoomCode(roomCode);
  const invalidCode = checkedCode && !!roomCode.trim() && !parsedCode;
  const cannotSubmit = !hasName || !parsedCode || loading || !agreed;

  return (
    <form
      aria-label={t.home.join_title}
      onSubmit={(event) => {
        event.preventDefault();
        if (!cannotSubmit) onJoin();
      }}
      data-tour="home-join-form"
      className="space-y-5 motion-safe:animate-in motion-safe:fade-in sm:space-y-6"
    >
      <h2 className="text-xl font-bold tracking-tight">{t.home.join_title}</h2>

      <div className="space-y-3">
        <Label
          htmlFor="roomCode"
          className="text-xs uppercase font-bold text-muted-foreground px-1"
        >
          {t.home.room_invite_label}
        </Label>
        <div className="relative">
          <Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            id="roomCode"
            placeholder={t.home.room_code_placeholder}
            value={roomCode}
            onChange={(event) => {
              onEdit();
              const value = event.target.value;
              setRoomCode(/^[a-z0-9]{0,5}$/i.test(value) ? value.toUpperCase() : value);
            }}
            onPaste={(event) => {
              const code = parseRoomCode(event.clipboardData.getData("text"));
              if (!code) return;
              event.preventDefault();
              onEdit();
              setRoomCode(code);
            }}
            onBlur={() => setCheckedCode(true)}
            aria-invalid={invalidCode || !!joinError || undefined}
            aria-describedby="room-code-help"
            className="h-12 border-primary/35 pl-12 font-mono text-base font-bold tracking-wide"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={256}
          />
        </div>
        <p id="room-code-help" className={invalidCode ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {invalidCode ? t.home.room_invite_invalid : t.home.room_invite_hint}
        </p>
        {joinError && <p role="alert" className="text-sm font-medium text-destructive">{joinError}</p>}
      </div>

      <Button
        type="button"
        variant="outline"
        role="switch"
        aria-checked={isSpectator}
        aria-labelledby="spectator-label"
        aria-describedby="spectator-details"
        onClick={() => {
          onEdit();
          setIsSpectator(!isSpectator);
        }}
        className={`flex items-center justify-between w-full p-3 rounded-xl border transition-all ${
          isSpectator
            ? "bg-primary/5 border-primary/20 shadow-inner"
            : "bg-background border-muted"
        }`}
      >
        <div className="text-left">
          <p id="spectator-label" className="text-sm font-bold">{t.home.enter_spectator}</p>
          <p id="spectator-details" className="mt-1 text-xs font-medium text-muted-foreground">
            {t.home.spectator_desc}
          </p>
        </div>
        <div
          aria-hidden="true"
          className={`w-10 h-6 shrink-0 rounded-full relative ${
            isSpectator ? "bg-primary" : "bg-muted"
          }`}
        >
          <div
            className={`absolute w-4 h-4 bg-white rounded-full top-1 transition-all ${
              isSpectator ? "left-5" : "left-1"
            }`}
          />
        </div>
      </Button>

      {!isSpectator && (
        <div className="space-y-3">
          <Label
            htmlFor="playerName"
            className="text-xs uppercase font-bold text-muted-foreground px-1"
          >
            {t.home.codename_label}
          </Label>
          <Input
            id="playerName"
            placeholder={t.home.codename_placeholder}
            value={playerName}
            onChange={(e) => {
              onEdit();
              setPlayerName(e.target.value);
            }}
            maxLength={20}
            className="h-12 bg-background/50 text-base font-medium"
          />
        </div>
      )}

      {/* CHECKBOX DE TERMOS E PRIVACIDADE */}
      <div className="flex items-start gap-3 px-1">
        <input
          type="checkbox"
          id="terms-join"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 rounded border-primary text-primary focus:ring-primary accent-primary cursor-pointer"
        />
        <label
          htmlFor="terms-join"
          className="text-xs text-muted-foreground leading-tight cursor-pointer select-none"
        >
          {t.common.terms_pre_link}
          <Link
            href="/terms"
            className="underline hover:text-primary"
            target="_blank"
          >
            {t.common.terms_link}
          </Link>
          {t.common.privacy_connector}
          <Link
            href="/privacy"
            className="underline hover:text-primary"
            target="_blank"
          >
            {t.common.privacy_link}
          </Link>
          {t.common.terms_post_link}
        </label>
      </div>

      <div className="space-y-3">
        <Button
          className="w-full h-14 rounded-xl font-bold text-lg"
          type="submit"
          disabled={cannotSubmit}
        >
          {loading ? (
            <>
              {t.home.locating}
              <Loader2 className="ml-2 h-5 w-5 animate-spin" />
            </>
          ) : (
            <>
              {t.home.enter_arena}
              <Swords className="ml-2 h-5 w-5" />
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full font-semibold"
          onClick={onBack}
        >
          {t.common.back}
        </Button>
      </div>
    </form>
  );
}
