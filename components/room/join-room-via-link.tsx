"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/language-context";
import { getFoodTypeLabel } from "@/lib/utils/food-type";
import {
  getLegacyParticipantStorageKey,
  getParticipantStorageKey,
} from "@/lib/utils/participant-storage";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { LogIn, User, Loader2 } from "lucide-react";
import type { Race } from "@/types/database";
import { toast } from "sonner";
import { isAlphanumericOnly, sanitizeAlphanumeric } from "@/lib/utils/username-validation";

interface JoinRoomViaLinkProps {
  race: Race;
  roomCode: string;
  trackInvite: boolean;
  onJoin: () => void;
  onBack: () => void;
}

export function JoinRoomViaLink({
  race,
  roomCode,
  trackInvite,
  onJoin,
  onBack,
}: JoinRoomViaLinkProps) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const foodTypeLabel = getFoodTypeLabel(race.food_type, language);
  const [mode, setMode] = useState<"guest" | "login" | "spectator">("guest");
  const [loading, setLoading] = useState(false);
  const [storedLogin, setStoredLogin] = useState<string | null>(null);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [loginStep, setLoginStep] = useState<"credentials" | "nickname">(
    "credentials",
  );
  const [pendingLogin, setPendingLogin] = useState<string | null>(null);

  const [nickname, setNickname] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const recordedRoom = useRef<string | null>(null);

  useEffect(() => {
    if (!trackInvite || recordedRoom.current === roomCode) return;
    recordedRoom.current = roomCode;
    void fetch(`/api/analytics/invite-open/${encodeURIComponent(roomCode)}`, {
      method: "POST",
      keepalive: true,
    }).catch(() => undefined);
  }, [roomCode, trackInvite]);

  useEffect(() => {
    const stored = localStorage.getItem("rodizio-race-login");
    const normalized = stored?.trim().toUpperCase() || null;
    setStoredLogin(normalized);
    setShowLoginForm(!normalized);
  }, []);

  useEffect(() => {
    if (mode !== "login") return;
    if (!storedLogin) {
      setLoginStep("credentials");
      setPendingLogin(null);
    }
  }, [mode, storedLogin]);

  const handleJoinAsGuest = async () => {
    if (!nickname.trim()) return;
    const normalizedNickname = nickname.trim();
    if (!isAlphanumericOnly(normalizedNickname)) {
      toast.error(t.account.username_format_invalid);
      return;
    }
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: existingByName } = await supabase
        .from("participants")
        .select("id, login_code")
        .eq("race_id", race.id)
        .ilike("name", normalizedNickname)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const storageKey = getParticipantStorageKey(roomCode, null);

      if (existingByName) {
        const existingLogin = existingByName.login_code?.trim().toUpperCase();
        if (existingLogin) {
          toast.error(
            t.room?.codename_taken ??
              t.room.codename_taken,
          );
          return;
        }

        localStorage.setItem(storageKey, existingByName.id);
        onJoin();
        return;
      }

      const { data: newParticipant, error } = await supabase
        .from("participants")
        .insert({
          race_id: race.id,
          name: normalizedNickname,
          items_eaten: 0,
          login_code: null,
        })
        .select()
        .single();

      if (error) throw error;

      localStorage.setItem(storageKey, newParticipant.id);
      onJoin();
    } catch (error) {
      console.error("Erro ao entrar como convidado:", error);
      toast.error(t.join_room_via_link.join_room_error);
    } finally {
      setLoading(false);
    }
  };

  const joinWithLogin = async (
    normalizedUsername: string,
    desiredName: string,
  ) => {
    const supabase = createClient();
    const { data: existingParticipant } = await supabase
      .from("participants")
      .select("id")
      .eq("race_id", race.id)
      .eq("login_code", normalizedUsername)
      .maybeSingle();

    const storageKey = getParticipantStorageKey(roomCode, normalizedUsername);

    if (existingParticipant) {
      const { data: nameConflict } = await supabase
        .from("participants")
        .select("id, login_code")
        .eq("race_id", race.id)
        .ilike("name", desiredName)
        .neq("id", existingParticipant.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (nameConflict && nameConflict.login_code !== normalizedUsername) {
        toast.error(
          t.room?.codename_taken ??
            t.room.codename_taken,
        );
        return;
      }

      await supabase
        .from("participants")
        .update({ name: desiredName })
        .eq("id", existingParticipant.id);

      localStorage.setItem(storageKey, existingParticipant.id);
      onJoin();
      return;
    }

    const { data: existingByName } = await supabase
      .from("participants")
      .select("id, login_code")
      .eq("race_id", race.id)
      .ilike("name", desiredName)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingByName) {
      if (!existingByName.login_code) {
        await supabase
          .from("participants")
          .update({ login_code: normalizedUsername, name: desiredName })
          .eq("id", existingByName.id);
        localStorage.setItem(storageKey, existingByName.id);
        onJoin();
        return;
      }

      if (existingByName.login_code !== normalizedUsername) {
        toast.error(
          t.room?.codename_taken ??
            t.room.codename_taken,
        );
        return;
      }

      localStorage.setItem(storageKey, existingByName.id);
      await supabase
        .from("participants")
        .update({ name: desiredName })
        .eq("id", existingByName.id);
      onJoin();
      return;
    }

    const { data: newParticipant, error: insertError } = await supabase
      .from("participants")
      .insert({
        race_id: race.id,
        name: desiredName,
        items_eaten: 0,
        login_code: normalizedUsername,
        is_vip: false,
      })
      .select()
      .single();

    if (insertError) throw insertError;
    localStorage.setItem(storageKey, newParticipant.id);
    onJoin();
  };

  const handleJoinAsLogged = async () => {
    if (!storedLogin) return;
    setLoading(true);

    try {
      const normalizedUsername = storedLogin.trim().toUpperCase();
      const desiredName = nickname.trim() || normalizedUsername;
      if (!isAlphanumericOnly(desiredName)) {
        toast.error(t.account.username_format_invalid);
        return;
      }

      localStorage.setItem("rodizio-race-login", normalizedUsername);
      localStorage.removeItem(getLegacyParticipantStorageKey(roomCode));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("rodizio-login-updated"));
      }
      await joinWithLogin(normalizedUsername, desiredName);
    } catch (error) {
      console.error("Erro ao entrar com a conta:", error);
      toast.error(t.join_room_via_link.login_join_error);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginAndJoin = async () => {
    if (!username.trim() || !password.trim()) return;
    setLoading(true);

    try {
      const supabase = createClient();
      const normalizedUsername = username.trim().toUpperCase();
      if (!isAlphanumericOnly(normalizedUsername)) {
        toast.error(t.account.username_format_invalid);
        return;
      }

      const { data: loginSuccess, error: loginError } = await supabase.rpc(
        "verify_login",
        {
          p_username: normalizedUsername,
          p_password: password,
        },
      );

      if (loginError || !loginSuccess) {
        toast.error(t.account.invalid_credentials);
        setLoading(false);
        return;
      }

      localStorage.setItem("rodizio-race-login", normalizedUsername);
      localStorage.removeItem(getLegacyParticipantStorageKey(roomCode));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("rodizio-login-updated"));
      }
      setStoredLogin(normalizedUsername);

      const { data: existingParticipant } = await supabase
        .from("participants")
        .select("id")
        .eq("race_id", race.id)
        .eq("login_code", normalizedUsername)
        .maybeSingle();

      if (existingParticipant) {
        const storageKey = getParticipantStorageKey(roomCode, normalizedUsername);
        localStorage.setItem(storageKey, existingParticipant.id);
        onJoin();
        return;
      }

      setPendingLogin(normalizedUsername);
      setNickname(normalizedUsername);
      setLoginStep("nickname");
    } catch (error) {
      console.error("Erro ao fazer login:", error);
      toast.error(t.join_room_via_link.login_join_error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="motion-screen min-h-screen px-4 py-4 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex w-full justify-end gap-2 border-b border-border pb-3">
          <LanguageToggle />
          <ThemeToggle />
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            {t.room.join_via_link_title}
          </h1>
          <p className="text-muted-foreground">
            {t.room.competition_of}{" "}
            <span className="font-bold text-foreground">{foodTypeLabel}</span>
            <span className="ml-2 font-mono text-sm">{roomCode}</span>
          </p>
          <p className="text-sm text-muted-foreground">{t.room.invited_player_hint}</p>
        </div>

        <Card className="gap-3 overflow-hidden p-3 sm:p-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
            <button
              type="button"
              aria-pressed={mode === "guest"}
              onClick={() => setMode("guest")}
              className={`min-h-11 rounded-lg px-1 py-2 text-xs font-semibold leading-tight transition-colors ${
                mode === "guest"
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.account?.guest || t.join_room_via_link.enter_as_guest}
            </button>
            <button
              type="button"
              aria-pressed={mode === "login"}
              onClick={() => setMode("login")}
              className={`min-h-11 rounded-lg px-1 py-2 text-xs font-semibold leading-tight transition-colors ${
                mode === "login"
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.account?.enter_btn || t.join_room_via_link.enter_with_account}
            </button>
            <button
              type="button"
              aria-pressed={mode === "spectator"}
              onClick={() => setMode("spectator")}
              className={`min-h-11 rounded-lg px-1 py-2 text-xs font-semibold leading-tight transition-colors ${
                mode === "spectator"
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.home.enter_spectator}
            </button>
          </div>

          <div className="space-y-4 px-1 pb-1">
            {mode === "guest" ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="invite-nickname">{t.room.enter_nickname_to_join}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="invite-nickname"
                      className="h-11 pl-9 text-lg"
                      autoFocus
                      placeholder={t.room.invite_nickname_placeholder}
                      value={nickname}
                      onChange={(e) => setNickname(sanitizeAlphanumeric(e.target.value))}
                      maxLength={20}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleJoinAsGuest();
                      }}
                    />
                  </div>
                </div>
                <Button
                  className="w-full min-h-11"
                  onClick={handleJoinAsGuest}
                  disabled={loading || !nickname.trim()}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    t.room.join_action
                  )}
                </Button>
              </div>
            ) : mode === "login" ? (
              <div className="space-y-4">
                {storedLogin && !showLoginForm ? (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label>{t.room.enter_nickname_to_join}</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          className="h-11 pl-9 text-lg"
                          placeholder={t.room.invite_nickname_placeholder}
                          value={nickname}
                          onChange={(e) => setNickname(sanitizeAlphanumeric(e.target.value))}
                          maxLength={20}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t.account.logged_as}{" "}
                      <span className="font-semibold text-foreground">
                        {storedLogin}
                      </span>
                    </p>
                    <Button
                      className="w-full min-h-11"
                      onClick={handleJoinAsLogged}
                      disabled={loading}
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <>
                          <LogIn className="mr-2 h-4 w-4" />
                          {t.account.login_btn}
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full text-xs uppercase tracking-widest"
                      onClick={() => {
                        setShowLoginForm(true);
                        setLoginStep("credentials");
                        setPendingLogin(null);
                      }}
                    >
                      {t.account.use_other_account}
                    </Button>
                  </div>
                ) : (
                  <>
                    {loginStep === "credentials" ? (
                      <>
                        <div className="space-y-2">
                          <Label>{t.account.username_label}</Label>
                          <Input
                            className="h-11 text-lg"
                            placeholder={t.room.invite_nickname_placeholder}
                            value={username}
                            onChange={(e) => setUsername(sanitizeAlphanumeric(e.target.value))}
                            maxLength={20}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>{t.account.password_label}</Label>
                          <Input
                            type="password"
                            className="h-11 text-lg"
                            placeholder="******"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleLoginAndJoin();
                            }}
                          />
                        </div>
                        <Button
                          className="w-full min-h-11"
                          onClick={handleLoginAndJoin}
                          disabled={
                            loading || !username.trim() || !password.trim()
                          }
                        >
                          {loading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <>
                              <LogIn className="mr-2 h-4 w-4" />
                              {t.account.login_btn}
                            </>
                          )}
                        </Button>
                      </>
                    ) : (
                      <>
                        <div className="space-y-2">
                          <Label>{t.room.enter_nickname_to_join}</Label>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              className="h-11 pl-9 text-lg"
                              placeholder={t.room.invite_nickname_placeholder}
                              value={nickname}
                              onChange={(e) => setNickname(sanitizeAlphanumeric(e.target.value))}
                              maxLength={20}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && pendingLogin) {
                                  const desiredName = nickname.trim() || pendingLogin;
                                  if (!isAlphanumericOnly(desiredName)) {
                                    toast.error(t.account.username_format_invalid);
                                    return;
                                  }
                                  setLoading(true);
                                  joinWithLogin(
                                    pendingLogin,
                                    desiredName,
                                  )
                                    .catch((error) => {
                                      console.error(error);
                                      toast.error(
                                        t.join_room_via_link.login_join_error,
                                      );
                                    })
                                    .finally(() => setLoading(false));
                                }
                              }}
                            />
                          </div>
                        </div>
                        <Button
                          className="w-full min-h-11"
                          onClick={() => {
                            if (!pendingLogin) return;
                            const desiredName = nickname.trim() || pendingLogin;
                            if (!isAlphanumericOnly(desiredName)) {
                              toast.error(t.account.username_format_invalid);
                              return;
                            }
                            setLoading(true);
                            joinWithLogin(
                              pendingLogin,
                              desiredName,
                            )
                              .catch((error) => {
                                console.error(error);
                                toast.error(
                                  t.join_room_via_link.login_join_error,
                                );
                              })
                              .finally(() => setLoading(false));
                          }}
                          disabled={loading || !pendingLogin}
                        >
                          {loading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            t.room.join_action
                          )}
                        </Button>
                      </>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <p className="text-xs text-muted-foreground">
                  {t.home.spectator_desc}
                </p>
                <Button
                  className="w-full min-h-11"
                  onClick={() => router.push(`/sala/${roomCode}?spectator=1`)}
                >
                  {t.home.enter_spectator}
                </Button>
              </div>
            )}
          </div>
        </Card>

        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={onBack}>
            {t.common.back}
          </Button>
        </div>
      </div>
    </main>
  );
}
