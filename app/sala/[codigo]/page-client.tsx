"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ChangeEvent,
} from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Plus,
  ChevronLeft,
  Settings,
  Check,
  Copy,
  QrCode,
  UserPlus,
  Camera,
  Menu,
  CircleX,
} from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";

import { RoomHeader } from "@/components/room/room-header";
import { RoomInfo } from "@/components/room/room-info";
import { PersonalProgress } from "@/components/room/personal-progress";
import { RankingSection } from "@/components/room/ranking-section";
import { HallOfFame } from "@/components/room/hall-of-fame";
import { RaceTrack } from "@/components/room/race-track";
import { RoomUnavailable } from "@/components/room/room-unavailable";
import { rememberRoom } from "@/lib/utils/recent-room";
import { LoadingScreen } from "@/components/room/loading-screen";
import { JoinRoomViaLink } from "@/components/room/join-room-via-link"; // NOVO IMPORT
import { PhotoFeed } from "@/components/room/photo-feed";

import {
  getLegacyParticipantStorageKey,
  getParticipantStorageKey,
} from "@/lib/utils/participant-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import type { Race, Participant } from "@/types/database";
import { TeamSelection } from "@/components/room/team-selection";
import { useLanguage } from "@/contexts/language-context";
import { useNotifications } from "@/contexts/notifications-context";
import { getFoodTypeUnit } from "@/lib/utils/food-type";
import { AccountMenuOverlay } from "@/components/account/account-menu-overlay";
import { AccountNotificationSettings } from "@/components/account/account-notification-settings";
import {
  getAvatarRewardCopy,
  getRecoveryEmailCopy,
} from "@/lib/notifications/inbox-copy";
import {
  isAlphanumericOnly,
  sanitizeAlphanumeric,
} from "@/lib/utils/username-validation";
import {
  buildRoomInviteUrl,
  buildRoomQrPagePath,
  normalizeInviteLanguage,
} from "@/lib/utils/room-invite";

export default function RoomPage() {
  const { t, language } = useLanguage();
  const { removeNotification, upsertNotification } = useNotifications();
  const uiText = {
    fill_all_fields: {
      pt: "Preencha todos os campos.",
      en: "Fill in all fields.",
      es: "Completa todos los campos.",
      fr: "Remplissez tous les champs.",
    },
    current_password_incorrect: {
      pt: "Senha atual incorreta.",
      en: "Current password is incorrect.",
      es: "La contraseña actual es incorrecta.",
      fr: "Le mot de passe actuel est incorrect.",
    },
    password_updated: {
      pt: "Senha trocada com sucesso.",
      en: "Password updated successfully.",
      es: "Contraseña actualizada con éxito.",
      fr: "Mot de passe mis à jour avec succès.",
    },
    password_update_unavailable: {
      pt: "Nao foi possivel atualizar a senha.",
      en: "Unable to update the password.",
      es: "No fue posible actualizar la contraseña.",
      fr: "Impossible de mettre à jour le mot de passe.",
    },
    remove_player_error: {
      pt: "Nao foi possivel remover o jogador.",
      en: "Unable to remove player.",
      es: "No fue posible eliminar al jugador.",
      fr: "Impossible de supprimer le joueur.",
    },
    photo_send_error: {
      pt: "Nao foi possivel enviar a foto.",
      en: "Unable to send the photo.",
      es: "No fue posible enviar la foto.",
      fr: "Impossible d'envoyer la photo.",
    },
    score_update_error: {
      pt: "Nao foi possivel atualizar o placar.",
      en: "Unable to update the score.",
      es: "No fue posible actualizar el marcador.",
      fr: "Impossible de mettre a jour le score.",
    },
    end_race_error: {
      pt: "Nao foi possivel encerrar a corrida.",
      en: "Unable to end the race.",
      es: "No fue posible terminar la carrera.",
      fr: "Impossible de terminer la course.",
    },
    claim_enter_code: {
      pt: "Digite o codigo.",
      en: "Enter the code.",
      es: "Ingresa el codigo.",
      fr: "Entrez le code.",
    },
    claim_register_error: {
      pt: "Erro ao registrar.",
      en: "Registration error.",
      es: "Error al registrar.",
      fr: "Erreur lors de l'enregistrement.",
    },
    claim_register_unavailable: {
      pt: "Nao foi possivel registrar o avatar.",
      en: "Unable to register the avatar.",
      es: "No fue posible registrar el avatar.",
      fr: "Impossible d'enregistrer l'avatar.",
    },
    claim_registered_success: {
      pt: "Avatar registrado com sucesso.",
      en: "Avatar registered successfully.",
      es: "Avatar registrado con exito.",
      fr: "Avatar enregistre avec succes.",
    },
    claim_prompt_label: {
      pt: "Codigo de resgate",
      en: "Claim code",
      es: "Codigo de canje",
      fr: "Code de redemption",
    },
    claim_prompt_placeholder: {
      pt: "EX: BETA-2025-01",
      en: "E.g. BETA-2025-01",
      es: "Ej: BETA-2025-01",
      fr: "Ex: BETA-2025-01",
    },
    recovery_email_label: {
      pt: "E-mail de recuperacao",
      en: "Recovery email",
      es: "Correo de recuperacion",
      fr: "E-mail de recuperation",
    },
    recovery_email_placeholder: {
      pt: "voce@email.com",
      en: "you@email.com",
      es: "tu@email.com",
      fr: "vous@email.com",
    },
    recovery_email_save_error: {
      pt: "Nao foi possivel salvar o e-mail.",
      en: "Could not save the email.",
      es: "No se pudo guardar el correo.",
      fr: "Impossible d'enregistrer l'e-mail.",
    },
    recovery_email_saved: {
      pt: "E-mail de recuperacao salvo.",
      en: "Recovery email saved.",
      es: "Correo de recuperacion guardado.",
      fr: "E-mail de recuperation enregistre.",
    },
    update_btn: {
      pt: "Atualizar",
      en: "Update",
      es: "Actualizar",
      fr: "Mettre a jour",
    },
    save_btn: {
      pt: "Salvar",
      en: "Save",
      es: "Guardar",
      fr: "Enregistrer",
    },
    welcome_premium_error: {
      pt: "Nao foi possivel liberar o avatar premium.",
      en: "Unable to unlock premium avatar.",
      es: "No fue posible desbloquear el avatar premium.",
      fr: "Impossible de debloquer l'avatar premium.",
    },
    welcome_premium_title: {
      pt: "Boa noticia! Voce pode desbloquear um avatar premium!",
      en: "Good news! You can unlock one premium avatar!",
      es: "Buenas noticias! Puedes desbloquear un avatar premium!",
      fr: "Bonne nouvelle ! Vous pouvez debloquer un avatar premium !",
    },
    welcome_premium_claimed_prefix: {
      pt: "Avatares premium resgatados",
      en: "Claimed premium avatars",
      es: "Avatares premium reclamados",
      fr: "Avatars premium recuperes",
    },
    welcome_premium_choose_later: {
      pt: "Escolher depois",
      en: "Choose later",
      es: "Elegir despues",
      fr: "Choisir plus tard",
    },
    welcome_premium_confirm_title: {
      pt: "Confirmar desbloqueio",
      en: "Confirm unlock",
      es: "Confirmar desbloqueo",
      fr: "Confirmer le debloquage",
    },
    welcome_premium_confirm_message: {
      pt: "Deseja desbloquear um avatar premium? Esta escolha nao pode ser desfeita.",
      en: "Unlock this premium avatar? This choice cannot be undone.",
      es: "Quieres desbloquear este avatar premium? Esta eleccion no se puede deshacer.",
      fr: "Voulez-vous debloquer cet avatar premium ? Ce choix est definitif.",
    },
    welcome_premium_confirm_cancel: {
      pt: "Cancelar",
      en: "Cancel",
      es: "Cancelar",
      fr: "Annuler",
    },
    welcome_premium_confirm_unlock: {
      pt: "Desbloquear avatar",
      en: "Unlock avatar",
      es: "Desbloquear avatar",
      fr: "Debloquer avatar",
    },
    premium_credits_available: {
      pt: "Créditos premium disponíveis: {count}",
      en: "Premium credits available: {count}",
      es: "Créditos premium disponibles: {count}",
      fr: "Crédits premium disponibles : {count}",
    },
    invitation_code_label: {
      pt: "Código de convite",
      en: "Invitation code",
      es: "Código de invitación",
      fr: "Code d'invitation",
    },
  } as const;
  const tx = <K extends keyof typeof uiText>(key: K) => uiText[key][language];
  const LOGIN_STORAGE_KEY = "rodizio-race-login";

  const clearParticipantSession = (loginCode?: string | null) => {
    const participantKey = getParticipantStorageKey(roomCode, loginCode);
    localStorage.removeItem(participantKey);
    localStorage.removeItem(getLegacyParticipantStorageKey(roomCode));
  };
  const addCooldownMs = 4_000;

  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomCodeRaw = params.codigo as string;
  const roomCode = roomCodeRaw.toUpperCase();
  const isSpectator = searchParams.get("spectator") === "1";

  const [race, setRace] = useState<Race | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"missing" | "connection" | null>(null);
  const roomLoadRequest = useRef(0);
  const [copied, setCopied] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  // States existentes
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [isPremiumPlayer, setIsPremiumPlayer] = useState(false);
  const [exclusiveAvatars, setExclusiveAvatars] = useState<string[]>([]);
  const [unlockedPremiumAvatars, setUnlockedPremiumAvatars] = useState<
    string[]
  >([]);
  const [premiumClaimedCount, setPremiumClaimedCount] = useState(0);
  const [premiumClaimCredits, setPremiumClaimCredits] = useState(1);
  const [showWelcomePremiumGrid, setShowWelcomePremiumGrid] = useState(false);
  const [welcomePremiumOptions, setWelcomePremiumOptions] = useState<string[]>(
    [],
  );
  const [isLoadingWelcomePremium, setIsLoadingWelcomePremium] = useState(false);
  const [isClaimingWelcomePremium, setIsClaimingWelcomePremium] =
    useState(false);
  const [welcomePremiumError, setWelcomePremiumError] = useState<string | null>(
    null,
  );
  const [pendingWelcomePremiumAvatar, setPendingWelcomePremiumAvatar] =
    useState<string | null>(null);
  const [loggedUsername, setLoggedUsername] = useState<string | null>(null);
  const [invitationCode, setInvitationCode] = useState<string | null>(null);
  const [showAccountOverlay, setShowAccountOverlay] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showPasswordSuccess, setShowPasswordSuccess] = useState(false);
  const [showConnectOverlay, setShowConnectOverlay] = useState(false);
  const [accountFlow, setAccountFlow] = useState<"login" | "create">("login");
  const [accountUsername, setAccountUsername] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountConfirmPassword, setAccountConfirmPassword] = useState("");
  const [accountAcceptTerms, setAccountAcceptTerms] = useState(false);
  const [accountStatus, setAccountStatus] = useState<string | null>(null);
  const [accountUsernameAvailability, setAccountUsernameAvailability] =
    useState<"checking" | "available" | "unavailable" | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const [nameStatus, setNameStatus] = useState<string | null>(null);
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showAddToHomeHelp, setShowAddToHomeHelp] = useState(false);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimCode, setClaimCode] = useState("");
  const [claimStatus, setClaimStatus] = useState<string | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);
  const [recoveryEmailInput, setRecoveryEmailInput] = useState("");
  const [savedRecoveryEmail, setSavedRecoveryEmail] = useState<string | null>(
    null,
  );
  const [isSavingRecoveryEmail, setIsSavingRecoveryEmail] = useState(false);
  const [recoveryEmailStatus, setRecoveryEmailStatus] = useState<string | null>(
    null,
  );
  const [promoPermissions, setPromoPermissions] = useState<string[]>([]);
  const [hasLoadedPremiumCredits, setHasLoadedPremiumCredits] = useState(false);
  const [needsJoinPrompt, setNeedsJoinPrompt] = useState(true);
  const [raceView, setRaceView] = useState<"live" | "photos">("live");
  const [hasPhotoTimeline, setHasPhotoTimeline] = useState(false);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [currentParticipantId, setCurrentParticipantId] = useState<
    string | null
  >(null);
  const [showEndRaceToast, setShowEndRaceToast] = useState(false);
  const [showManageMenu, setShowManageMenu] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Participant | null>(null);
  const [isRemovingPlayer, setIsRemovingPlayer] = useState(false);
  const [cooldownToast, setCooldownToast] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);
  const [isAddCooldownActive, setIsAddCooldownActive] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoSendStatus, setPhotoSendStatus] = useState<
    "success" | "error" | null
  >(null);
  const photoSendTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [photoTarget, setPhotoTarget] = useState<{
    participantId: string;
    itemNumber: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPhotoModeEnabled = !!race?.photo_mode;
  const isPhotoRequired = !!race?.photo_mode && !!race?.photo_required;

  useEffect(() => {
    if (!isPhotoModeEnabled || !race?.room_code || !currentParticipantId) {
      setHasPhotoTimeline(false);
      return;
    }
    let ignore = false;
    fetch(
      `/api/race-photos/timeline?roomCode=${encodeURIComponent(
        race.room_code,
      )}&participantId=${encodeURIComponent(currentParticipantId)}`,
    )
      .then((response) => {
        if (response.status === 403) return { photos: [] };
        return response.json().catch(() => ({ photos: [] }));
      })
      .then((data) => {
        if (ignore) return;
        const photos = Array.isArray(data?.photos) ? data.photos : [];
        setHasPhotoTimeline(photos.length > 0);
      })
      .catch(() => {
        if (!ignore) setHasPhotoTimeline(false);
      });
    return () => {
      ignore = true;
    };
  }, [isPhotoModeEnabled, race?.room_code, currentParticipantId]);

  useEffect(() => {
    if (!hasPhotoTimeline && raceView === "photos") {
      setRaceView("live");
    }
  }, [hasPhotoTimeline, raceView]);

  const handleCopyCode = async () => {
    const lang = normalizeInviteLanguage(
      language ?? localStorage.getItem("rodizio-lang"),
    );
    const inviteUrl = buildRoomInviteUrl(window.location.origin, roomCode, lang);
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t.room.copy_link_error);
    }
  };

  const handleOpenQrPage = () => {
    const lang = normalizeInviteLanguage(
      language ?? localStorage.getItem("rodizio-lang"),
    );
    router.push(buildRoomQrPagePath(roomCode, lang));
  };

  const handleExit = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/");
  };

  const lastAddAtRef = useRef<number | null>(null);
  const cooldownToastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const addCooldownTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const formatAccountLabel = (value: string) =>
    value.length > 16 ? `${value.slice(0, 16)}...` : value;

  const loadPromoPermissions = async () => {
    if (!loggedUsername) {
      setPromoPermissions([]);
      return;
    }
    setIsLoadingPermissions(true);
    try {
      const response = await fetch(
        `/api/promo-codes/permissions?loginCode=${encodeURIComponent(
          loggedUsername.trim().toUpperCase(),
        )}`,
      );
      const data = await response.json().catch(() => ({}));
      const avatars = Array.isArray(data?.avatars) ? data.avatars : [];
      setPromoPermissions(avatars);
    } catch {
      setPromoPermissions([]);
    } finally {
      setIsLoadingPermissions(false);
    }
  };

  const handleSaveRecoveryEmail = async () => {
    if (!loggedUsername || !recoveryEmailInput.trim()) {
      setRecoveryEmailStatus(tx("fill_all_fields"));
      return;
    }
    setIsSavingRecoveryEmail(true);
    setRecoveryEmailStatus(null);
    try {
      const response = await fetch("/api/account/recovery-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loginCode: loggedUsername.trim().toUpperCase(),
          email: recoveryEmailInput.trim().toLowerCase(),
        }),
      });
      if (!response.ok) {
        setRecoveryEmailStatus(tx("recovery_email_save_error"));
        return;
      }
      setSavedRecoveryEmail(recoveryEmailInput.trim().toLowerCase());
      setRecoveryEmailStatus(tx("recovery_email_saved"));
    } catch {
      setRecoveryEmailStatus(tx("recovery_email_save_error"));
    } finally {
      setIsSavingRecoveryEmail(false);
    }
  };

  const handleClaimExclusiveAvatar = async () => {
    if (!loggedUsername) return;
    const trimmedCode = claimCode.trim();
    if (!trimmedCode) {
      setClaimStatus(tx("claim_enter_code"));
      return;
    }
    setIsClaiming(true);
    setClaimStatus(null);
    try {
      const response = await fetch("/api/exclusive-avatars/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loginCode: loggedUsername.trim().toUpperCase(),
          code: trimmedCode,
        }),
      });
      const data = await response.json().catch(() => ({}));
      const status = String(data?.status || "");
      if (status === "claimed" || status === "already_claimed") {
        setClaimStatus(tx("claim_registered_success"));
        setClaimCode("");
        return;
      }
      if (status === "invalid") {
        setClaimStatus(tx("claim_register_error"));
        return;
      }
      setClaimStatus(tx("claim_register_unavailable"));
    } catch {
      setClaimStatus(tx("claim_register_unavailable"));
    } finally {
      setIsClaiming(false);
    }
  };

  const getItemLabel = (count: number) => {
    if (!race) return "";
    return getFoodTypeUnit(race.food_type, language, count) || "unidades";
  };

  const loadRoomData = async () => {
    const requestId = ++roomLoadRequest.current;
    try {
      const supabase = createClient();
      const { data: raceData, error: raceError } = await supabase
        .from("races")
        .select()
        .eq("room_code", roomCode)
        .maybeSingle();

      if (requestId !== roomLoadRequest.current) return;
      if (raceError) throw raceError;
      if (!raceData) {
        setRace(null);
        setLoadError("missing");
        return;
      }

      const { data: participantsData, error: participantsError } = await supabase
        .from("participants")
        .select()
        .eq("race_id", raceData.id)
        .order("items_eaten", { ascending: false });

      if (requestId !== roomLoadRequest.current) return;
      if (participantsError) throw participantsError;
      setRace(raceData);
      setLoadError(null);
      setLoading(false);

      if (participantsData) {
        setParticipants(participantsData);
        let resolvedParticipantId: string | null = null;
        if (!isSpectator) {
          const loginCode = localStorage.getItem(LOGIN_STORAGE_KEY);
          const normalizedLogin = loginCode?.trim().toUpperCase();
          const storageKey = getParticipantStorageKey(roomCode, normalizedLogin);
          const legacyStorageKey = getLegacyParticipantStorageKey(roomCode);
          const scopedStoredId = localStorage.getItem(storageKey);
          const legacyStoredId = localStorage.getItem(legacyStorageKey);

          const isStoredParticipantCompatible = (participantId: string) => {
            const storedParticipant = participantsData.find(
              (participant) => participant.id === participantId,
            );
            if (!storedParticipant) return false;

            const storedLogin = storedParticipant.login_code?.trim().toUpperCase() ?? null;
            if (normalizedLogin) {
              return storedLogin === normalizedLogin;
            }

            return !storedLogin;
          };

          if (scopedStoredId) {
            if (isStoredParticipantCompatible(scopedStoredId)) {
              resolvedParticipantId = scopedStoredId;
            } else {
              localStorage.removeItem(storageKey);
            }
          }

          if (!resolvedParticipantId && legacyStoredId) {
            if (isStoredParticipantCompatible(legacyStoredId)) {
              resolvedParticipantId = legacyStoredId;
              localStorage.setItem(storageKey, legacyStoredId);
            }
            localStorage.removeItem(legacyStorageKey);
          }

          if (!resolvedParticipantId) {
            if (normalizedLogin) {
              const match = participantsData.find((participant) => {
                const loginMatch = participant.login_code?.trim().toUpperCase();
                const nameMatch = participant.name?.trim().toUpperCase();
                return (
                  loginMatch === normalizedLogin ||
                  nameMatch === normalizedLogin
                );
              });
              if (match) {
                resolvedParticipantId = match.id;
                localStorage.setItem(storageKey, match.id);
                localStorage.removeItem(legacyStorageKey);
              }
            }
          }
        }

        setCurrentParticipantId(resolvedParticipantId);

        if (
          raceData.photo_mode &&
          raceData.room_code &&
          resolvedParticipantId
        ) {
          try {
            const response = await fetch(
              `/api/race-photos/timeline?roomCode=${encodeURIComponent(
                raceData.room_code,
              )}&participantId=${encodeURIComponent(resolvedParticipantId)}`,
            );
            const data =
              response.status === 403
                ? { photos: [] }
                : await response.json().catch(() => ({ photos: [] }));
            const photos = Array.isArray(data?.photos) ? data.photos : [];
            if (requestId === roomLoadRequest.current) setHasPhotoTimeline(photos.length > 0);
          } catch {
            if (requestId === roomLoadRequest.current) setHasPhotoTimeline(false);
          }
        } else {
          setHasPhotoTimeline(false);
        }
      }
    } catch (error) {
      if (requestId === roomLoadRequest.current) {
        console.error(error);
        setLoadError("connection");
      }
    } finally {
      if (requestId === roomLoadRequest.current) setLoading(false);
    }
  };

  const updateCount = async (participantId: string, change: number) => {
    if (participantId !== currentParticipantId || !race?.is_active) return;
    const p = participants.find((item) => item.id === participantId);
    if (!p) return;

    const response = await fetch("/api/participants/update-score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomCode,
        participantId,
        change,
      }),
    });

    if (!response.ok) {
      throw new Error("score_update_failed");
    }
  };

  const showCooldownMessage = (event?: MouseEvent<HTMLButtonElement>) => {
    const messages = t.room.cooldown_messages;
    const message = messages[Math.floor(Math.random() * messages.length)];
    const fallbackX = Math.round(window.innerWidth / 2);
    const fallbackY = Math.round(window.innerHeight / 2);
    setCooldownToast({
      text: message,
      x: (event?.clientX ?? fallbackX) - 28,
      y: event?.clientY ?? fallbackY,
    });
    if (cooldownToastTimeoutRef.current) {
      clearTimeout(cooldownToastTimeoutRef.current);
    }
    cooldownToastTimeoutRef.current = setTimeout(() => {
      setCooldownToast(null);
    }, 1500);
  };

  const checkAddCooldown = (event?: MouseEvent<HTMLButtonElement>) => {
    const now = Date.now();
    const lastAddAt = lastAddAtRef.current ?? 0;
    const remaining = addCooldownMs - (now - lastAddAt);
    if (remaining > 0) {
      showCooldownMessage(event);
      return false;
    }
    lastAddAtRef.current = now;
    setIsAddCooldownActive(true);
    if (addCooldownTimeoutRef.current) {
      clearTimeout(addCooldownTimeoutRef.current);
    }
    addCooldownTimeoutRef.current = setTimeout(() => {
      setIsAddCooldownActive(false);
    }, addCooldownMs);
    return true;
  };

  const handlePhotoIncrement = (
    participantId: string,
    event?: MouseEvent<HTMLButtonElement>,
  ) => {
    if (!race) return;
    const participant = participants.find((item) => item.id === participantId);
    if (race.is_team_mode && !participant?.team) {
      toast.error(t.room.choose_team_required ?? "Escolha um time para jogar.");
      return;
    }
    if (!checkAddCooldown(event)) return;
    if (!loggedUsername) {
      toast.error(t.room.login_to_use_camera);
      return;
    }
    if (!participant?.login_code) {
      toast.error(t.room.login_to_use_camera);
      return;
    }
    if (isUploadingPhoto) return;
    const nextCount = Math.max(0, participant.items_eaten + 1);
    setPhotoTarget({ participantId, itemNumber: nextCount });
    fileInputRef.current?.click();
  };

  const handleUpdateCount = async (
    participantId: string,
    change: number,
    event?: MouseEvent<HTMLButtonElement>,
  ) => {
    if (change > 0 && race?.is_team_mode) {
      const participant = participants.find(
        (item) => item.id === participantId,
      );
      if (!participant?.team) {
        toast.error(
          t.room.choose_team_required ?? "Escolha um time para jogar.",
        );
        return;
      }
    }
    if (change > 0 && isPhotoRequired) {
      handlePhotoIncrement(participantId, event);
      return;
    }

    if (change > 0 && !checkAddCooldown(event)) {
      return;
    }

    try {
      await updateCount(participantId, change);
    } catch {
      toast.error(tx("score_update_error"));
    }
  };

  const handlePhotoSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !photoTarget || !race) {
      setPhotoTarget(null);
      return;
    }

    const compressImage = async (input: File) => {
      if (input.type === "image/gif") return input;
      const maxSize = 1024;
      let quality = 0.7;
      let bitmap: ImageBitmap | null = null;
      try {
        bitmap = await createImageBitmap(input);
        let ratio = Math.min(
          1,
          maxSize / Math.max(bitmap.width, bitmap.height),
        );
        let blob: Blob | null = null;
        let targetWidth = Math.round(bitmap.width * ratio);
        let targetHeight = Math.round(bitmap.height * ratio);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return input;

        for (let attempt = 0; attempt < 5; attempt += 1) {
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          ctx.clearRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
          blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", quality),
          );
          if (blob && blob.size <= 1_000_000) break;
          quality = Math.max(0.5, quality - 0.1);
          ratio = ratio * 0.85;
          targetWidth = Math.max(320, Math.round(bitmap.width * ratio));
          targetHeight = Math.max(320, Math.round(bitmap.height * ratio));
        }

        if (!blob) return input;
        return new File([blob], input.name.replace(/\.\w+$/, ".jpg"), {
          type: "image/jpeg",
        });
      } catch {
        return input;
      } finally {
        bitmap?.close();
      }
    };

    if (!loggedUsername) {
      toast.error(t.room.login_to_use_camera);
      setPhotoSendStatus("error");
      setPhotoTarget(null);
      return;
    }

    setIsUploadingPhoto(true);
    setPhotoSendStatus(null);
    try {
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append("roomCode", roomCode);
      formData.append("participantId", photoTarget.participantId);
      formData.append("itemNumber", String(photoTarget.itemNumber));
      formData.append("loginCode", loggedUsername);
      formData.append("file", compressed);

      const response = await fetch("/api/race-photos/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        toast.error(tx("photo_send_error"));
        setPhotoSendStatus("error");
        return;
      }

      try {
        await updateCount(photoTarget.participantId, 1);
      } catch {
        toast.error(tx("score_update_error"));
        setPhotoSendStatus("error");
        return;
      }
      setPhotoSendStatus("success");
    } catch {
      toast.error(tx("photo_send_error"));
      setPhotoSendStatus("error");
    } finally {
      setIsUploadingPhoto(false);
      setPhotoTarget(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const updateAvatar = async (avatar: string) => {
    if (!currentParticipantId || isUpdatingAvatar) return;
    setIsUpdatingAvatar(true);
    try {
      const supabase = createClient();
      await supabase
        .from("participants")
        .update({ avatar })
        .eq("id", currentParticipantId);
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const updateTeam = async (teamId: string) => {
    if (!currentParticipantId || isUpdatingAvatar) return;
    setIsUpdatingAvatar(true);
    try {
      const supabase = createClient();
      await supabase
        .from("participants")
        .update({ team: teamId })
        .eq("id", currentParticipantId);
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const endRace = async () => {
    if (!race) return;
    setIsEnding(true);
    try {
      const response = await fetch("/api/races/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          requesterId: currentParticipantId,
        }),
      });

      if (!response.ok) {
        throw new Error("end_race_failed");
      }

      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      await loadRoomData();
    } catch {
      toast.error(tx("end_race_error"));
    } finally {
      setIsEnding(false);
    }
  };

  const handleEndRace = () => {
    if (isEnding) return;
    setShowEndRaceToast(true);
  };

  const confirmEndRace = async () => {
    if (isEnding) return;
    await endRace();
    setShowEndRaceToast(false);
  };

  const handleRemovePlayer = async () => {
    if (!removeTarget || !race || isRemovingPlayer || !currentParticipantId)
      return;
    setIsRemovingPlayer(true);
    try {
      const response = await fetch("/api/participants/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          requesterId: currentParticipantId,
          targetId: removeTarget.id,
        }),
      });
      if (!response.ok) {
        throw new Error("remove_failed");
      }
      if (removeTarget.id === currentParticipantId) {
        clearParticipantSession(loggedUsername);
        setCurrentParticipantId(null);
        setNeedsJoinPrompt(true);
      }
      setRemoveTarget(null);
    } catch {
      toast.error(tx("remove_player_error"));
    } finally {
      setIsRemovingPlayer(false);
    }
  };

  const toggleAccountOverlay = () => {
    setShowAccountOverlay((prev) => {
      const next = !prev;
      if (!next) {
        setShowPasswordForm(false);
        setPasswordStatus(null);
        setShowPasswordSuccess(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
        setShowClaimForm(false);
        setClaimStatus(null);
        setClaimCode("");
        setRecoveryEmailStatus(null);
      }
      return next;
    });
  };

  const handleLogout = () => {
    localStorage.removeItem(LOGIN_STORAGE_KEY);
    clearParticipantSession(loggedUsername);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(`rodizio-join-prompt-${roomCode}`);
      window.dispatchEvent(new Event("rodizio-login-updated"));
    }
    setLoggedUsername(null);
    setInvitationCode(null);
    setCurrentParticipantId(null);
    setNeedsJoinPrompt(true);
    setShowAccountOverlay(false);
    setShowPasswordForm(false);
    setNameStatus(null);
    setPasswordStatus(null);
    setShowPasswordSuccess(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setShowClaimForm(false);
    setClaimStatus(null);
    setClaimCode("");
    setSavedRecoveryEmail(null);
    setRecoveryEmailInput("");
    setRecoveryEmailStatus(null);
    router.push("/");
  };

  const handleChangePassword = async () => {
    if (!loggedUsername) return;
    const trimmedCurrent = currentPassword.trim();
    const trimmedNew = newPassword.trim();
    const trimmedConfirm = confirmNewPassword.trim();
    if (!trimmedCurrent || !trimmedNew || !trimmedConfirm) {
      setPasswordStatus(tx("fill_all_fields"));
      return;
    }
    if (trimmedNew !== trimmedConfirm) {
      setPasswordStatus(t.account.passwords_do_not_match);
      return;
    }
    if (trimmedNew.length < 6) {
      setPasswordStatus(t.account.password_too_short);
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordStatus(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("change_login_password", {
        p_username: loggedUsername.trim().toUpperCase(),
        p_old_password: trimmedCurrent,
        p_new_password: trimmedNew,
      });

      if (error) {
        setPasswordStatus(error.message || tx("current_password_incorrect"));
        return;
      }
      if (data === false) {
        setPasswordStatus(tx("current_password_incorrect"));
        return;
      }

      setPasswordStatus(tx("password_updated"));
      setShowPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setShowPasswordForm(false);
    } catch {
      setPasswordStatus(tx("password_update_unavailable"));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleUpdateName = async (nextName: string) => {
    if (!race || !currentParticipant) return;
    const trimmedName = nextName.trim().toUpperCase();
    if (!trimmedName) {
      setNameStatus(t.room.name_required ?? "Digite um nome valido.");
      return;
    }
    setIsUpdatingName(true);
    setNameStatus(null);
    try {
      const supabase = createClient();
      const { data: conflict } = await supabase
        .from("participants")
        .select("id")
        .eq("race_id", race.id)
        .ilike("name", trimmedName)
        .neq("id", currentParticipant.id)
        .limit(1)
        .maybeSingle();

      if (conflict) {
        setNameStatus(t.room.name_taken ?? "Esse nome ja esta em uso.");
        return;
      }

      const { error } = await supabase
        .from("participants")
        .update({ name: trimmedName })
        .eq("id", currentParticipant.id);

      if (error) {
        setNameStatus(t.account.connect_error);
        return;
      }

      await loadRoomData();
    } catch {
      setNameStatus(t.account.connect_error);
    } finally {
      setIsUpdatingName(false);
    }
  };

  const resetConnectForm = () => {
    setAccountUsername("");
    setAccountPassword("");
    setAccountConfirmPassword("");
    setAccountAcceptTerms(false);
    setAccountStatus(null);
    setAccountUsernameAvailability(null);
  };

  const closeConnectOverlay = () => {
    setShowConnectOverlay(false);
    resetConnectForm();
  };

  const attachLoginToParticipant = async (normalizedUsername: string) => {
    if (!race || !currentParticipant) return;
    const supabase = createClient();
    const { data: existingParticipant } = await supabase
      .from("participants")
      .select("id, items_eaten, avatar, team, name")
      .eq("race_id", race.id)
      .eq("login_code", normalizedUsername)
      .maybeSingle();

    const storageKey = getParticipantStorageKey(roomCode, normalizedUsername);

    if (
      existingParticipant &&
      existingParticipant.id !== currentParticipant.id
    ) {
      const itemsToKeep = Math.max(
        existingParticipant.items_eaten ?? 0,
        currentParticipant.items_eaten ?? 0,
      );
      await supabase
        .from("participants")
        .update({
          items_eaten: itemsToKeep,
          avatar: currentParticipant.avatar ?? existingParticipant.avatar,
          team: currentParticipant.team ?? existingParticipant.team,
          name: currentParticipant.name ?? existingParticipant.name,
        })
        .eq("id", existingParticipant.id);
      await supabase
        .from("participants")
        .delete()
        .eq("id", currentParticipant.id);
      localStorage.setItem(storageKey, existingParticipant.id);
      setCurrentParticipantId(existingParticipant.id);
    } else {
      await supabase
        .from("participants")
        .update({ login_code: normalizedUsername })
        .eq("id", currentParticipant.id);
      localStorage.setItem(storageKey, currentParticipant.id);
    }

    localStorage.setItem(LOGIN_STORAGE_KEY, normalizedUsername);
    localStorage.removeItem(getLegacyParticipantStorageKey(roomCode));
    setLoggedUsername(normalizedUsername);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("rodizio-login-updated"));
    }
    await loadRoomData();
  };

  const handleConnectLogin = async () => {
    if (!accountUsername.trim() || !accountPassword.trim()) return;
    setAccountLoading(true);
    setAccountStatus(null);
    try {
      const supabase = createClient();
      const normalizedUsername = accountUsername.trim().toUpperCase();
      if (!isAlphanumericOnly(normalizedUsername)) {
        setAccountStatus(t.account.username_format_invalid);
        return;
      }
      const { data, error } = await supabase.rpc("verify_login", {
        p_username: normalizedUsername,
        p_password: accountPassword,
      });

      if (error || !data) {
        setAccountStatus(t.account.invalid_credentials);
        return;
      }

      await attachLoginToParticipant(normalizedUsername);
      closeConnectOverlay();
    } catch (error) {
      console.error(error);
      setAccountStatus(t.account.connect_error);
    } finally {
      setAccountLoading(false);
    }
  };

  const isMissingColumn = (error: unknown, column: string) => {
    if (!error || typeof error !== "object") return false;
    const maybeError = error as any;
    const haystack = [
      maybeError.message,
      maybeError.details,
      maybeError.hint,
    ].filter(Boolean);
    return (
      maybeError.code === "42703" ||
      haystack.some((text: string) => text?.includes(column))
    );
  };

  const handleConnectCreate = async () => {
    if (!accountUsername.trim() || !accountPassword.trim()) return;
    if (accountPassword.trim().length < 6) {
      setAccountStatus(t.account.password_too_short);
      return;
    }
    if (accountPassword !== accountConfirmPassword) {
      setAccountStatus(t.account.passwords_do_not_match);
      return;
    }
    if (!accountAcceptTerms) {
      setAccountStatus(t.account.accept_terms_required);
      return;
    }
    setAccountLoading(true);
    setAccountStatus(null);
    try {
      const supabase = createClient();
      const normalizedUsername = accountUsername.trim().toUpperCase();
      if (!isAlphanumericOnly(normalizedUsername)) {
        setAccountStatus(t.account.username_format_invalid);
        return;
      }
      const { data, error } = await supabase.rpc("create_login", {
        p_username: normalizedUsername,
        p_password: accountPassword,
        p_preferred_language: language,
      });
      if (error || !data) {
        setAccountStatus(t.account.create_error);
        return;
      }

      const profilePayload = {
        login_code: normalizedUsername,
        terms_accepted_at: new Date().toISOString(),
        terms_version: "v1",
        premium_avatar_claim_credits: 1,
      };
      let { error: profileError } = await supabase
        .from("player_profiles")
        .upsert(profilePayload);

      if (
        profileError &&
        isMissingColumn(profileError, "premium_avatar_claim_credits")
      ) {
        const fallback = await supabase.from("player_profiles").upsert({
          login_code: normalizedUsername,
          terms_accepted_at: profilePayload.terms_accepted_at,
          terms_version: "v1",
        });
        profileError = fallback.error;
      }

      if (profileError) {
        setAccountStatus(t.account.connect_error);
        return;
      }

      await attachLoginToParticipant(normalizedUsername);
      closeConnectOverlay();
    } catch (error) {
      console.error(error);
      setAccountStatus(t.account.connect_error);
    } finally {
      setAccountLoading(false);
    }
  };

  useEffect(() => {
    if (!showConnectOverlay || accountFlow !== "create") {
      setAccountUsernameAvailability(null);
      return;
    }

    const normalizedUsername = accountUsername.trim().toUpperCase();
    if (normalizedUsername.length < 3) {
      setAccountUsernameAvailability(null);
      return;
    }

    if (!isAlphanumericOnly(normalizedUsername)) {
      setAccountUsernameAvailability("unavailable");
      return;
    }

    setAccountUsernameAvailability("checking");
    const timeout = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/account/availability?username=${encodeURIComponent(
            normalizedUsername,
          )}`,
        );
        if (!response.ok) {
          setAccountUsernameAvailability(null);
          return;
        }
        const data = await response.json().catch(() => ({}));
        setAccountUsernameAvailability(
          data?.available ? "available" : "unavailable",
        );
      } catch {
        setAccountUsernameAvailability(null);
      }
    }, 450);

    return () => clearTimeout(timeout);
  }, [accountFlow, accountUsername, showConnectOverlay]);

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    loadRoomData();
    const storedLogin = localStorage.getItem(LOGIN_STORAGE_KEY);
    setLoggedUsername(storedLogin || null);
    if (typeof document !== "undefined") {
      document.title = `Sala ${roomCode}`;
    }
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent.toLowerCase();
      const isIos = /iphone|ipad|ipod/.test(ua);
      const standaloneMatch = window.matchMedia?.("(display-mode: standalone)");
      const standalone =
        (window.navigator as any).standalone === true ||
        (standaloneMatch?.matches ?? false);
      setIsIosDevice(isIos);
      setIsStandalone(standalone);
    }

    const supabase = createClient();
    const channel = supabase
      .channel(`room:${roomCode}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "participants" },
        () => loadRoomData(),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "races" },
        () => loadRoomData(),
      )
      .subscribe();

    return () => {
      roomLoadRequest.current += 1;
      if (cooldownToastTimeoutRef.current) {
        clearTimeout(cooldownToastTimeoutRef.current);
      }
      if (addCooldownTimeoutRef.current) {
        clearTimeout(addCooldownTimeoutRef.current);
      }
      if (photoSendTimeoutRef.current) {
        clearTimeout(photoSendTimeoutRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [roomCode, isSpectator]);

  useEffect(() => {
    if (!photoSendStatus) return;
    if (photoSendTimeoutRef.current) {
      clearTimeout(photoSendTimeoutRef.current);
    }
    photoSendTimeoutRef.current = setTimeout(() => {
      setPhotoSendStatus(null);
    }, 1400);
  }, [photoSendStatus]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const joinPromptKey = `rodizio-join-prompt-${roomCode}`;
    const hasJoined = sessionStorage.getItem(joinPromptKey);
    setNeedsJoinPrompt(!hasJoined);
  }, [roomCode]);

  useEffect(() => {
    const handleLoginUpdated = () => {
      const storedLogin = localStorage.getItem(LOGIN_STORAGE_KEY);
      setLoggedUsername(storedLogin || null);
    };
    window.addEventListener("rodizio-login-updated", handleLoginUpdated);
    return () => {
      window.removeEventListener("rodizio-login-updated", handleLoginUpdated);
    };
  }, []);

  useEffect(() => {
    loadPromoPermissions();
  }, [loggedUsername]);

  useEffect(() => {
    const loadInvitationCode = async () => {
      if (!loggedUsername) {
        setInvitationCode(null);
        return;
      }

      const normalized = loggedUsername.trim().toUpperCase();
      try {
        const response = await fetch(
          `/api/account/referral-code?loginCode=${encodeURIComponent(normalized)}`
        );
        const data = await response.json().catch(() => ({}));
        const referralCode = typeof data?.referralCode === "string" ? data.referralCode : null;
        setInvitationCode(referralCode ?? normalized);
      } catch {
        setInvitationCode(normalized);
      }
    };

    loadInvitationCode();
  }, [loggedUsername]);

  useEffect(() => {
    const loadRecoveryEmail = async () => {
      if (!loggedUsername) {
        setSavedRecoveryEmail(null);
        setRecoveryEmailInput("");
        setRecoveryEmailStatus(null);
        return;
      }
      try {
        const response = await fetch(
          `/api/account/recovery-email?loginCode=${encodeURIComponent(
            loggedUsername.trim().toUpperCase(),
          )}`,
        );
        const data = await response.json().catch(() => ({}));
        const email = typeof data?.email === "string" ? data.email : null;
        setSavedRecoveryEmail(email);
        setRecoveryEmailInput(email ?? "");
      } catch {
        setSavedRecoveryEmail(null);
      }
    };
    loadRecoveryEmail();
  }, [loggedUsername]);

  useEffect(() => {
    const normalizedLogin = loggedUsername?.trim().toUpperCase() ?? null;

    if (!normalizedLogin || savedRecoveryEmail) {
      removeNotification("recovery-email", normalizedLogin);
      return;
    }

    const notification = getRecoveryEmailCopy(language);
    upsertNotification({
      action: "open-account",
      body: notification.body,
      id: "recovery-email",
      kind: "recovery-email",
      loginCode: normalizedLogin,
      title: notification.title,
    });
  }, [
    language,
    loggedUsername,
    removeNotification,
    savedRecoveryEmail,
    upsertNotification,
  ]);

  useEffect(() => {
    const normalizedLogin = loggedUsername?.trim().toUpperCase() ?? null;
    const canSyncAvatarRewardNotification =
      !normalizedLogin || hasLoadedPremiumCredits;
    const avatarRewardNotification = getAvatarRewardCopy(
      language,
      Math.max(0, premiumClaimCredits - premiumClaimedCount),
    );

    removeNotification("avatar-code-access", normalizedLogin);

    if (canSyncAvatarRewardNotification && (!normalizedLogin || !avatarRewardNotification)) {
      removeNotification("avatar-reward", normalizedLogin);
      return;
    }

    if (canSyncAvatarRewardNotification) {
      upsertNotification({
        body: avatarRewardNotification.body,
        href: null,
        id: "avatar-reward",
        kind: "avatar-reward",
        loginCode: normalizedLogin,
        title: avatarRewardNotification.title,
      });
    }
  }, [
    hasLoadedPremiumCredits,
    language,
    loggedUsername,
    premiumClaimCredits,
    premiumClaimedCount,
    removeNotification,
    upsertNotification,
  ]);

  const currentParticipant = participants.find(
    (p) => p.id === currentParticipantId,
  );

  useEffect(() => {
    let isMounted = true;
    const loadPlayerEntitlements = async () => {
      const loginCode = currentParticipant?.login_code?.trim().toUpperCase();
      if (!loginCode) {
        if (isMounted) {
          setIsPremiumPlayer(false);
          setExclusiveAvatars([]);
          setUnlockedPremiumAvatars([]);
          setPremiumClaimedCount(0);
          setPremiumClaimCredits(1);
          setHasLoadedPremiumCredits(false);
        }
        return;
      }

      try {
        const supabase = createClient();
        const { data: profileData, error: profileError } = await supabase
          .from("player_profiles")
          .select("is_premium,premium_avatar_claim_credits")
          .eq("login_code", loginCode)
          .maybeSingle();

        if (!profileError && isMounted) {
          setIsPremiumPlayer(!!profileData?.is_premium);
          const profileCredits = Number(
            profileData?.premium_avatar_claim_credits,
          );
          setPremiumClaimCredits(
            Number.isFinite(profileCredits)
              ? Math.max(0, Math.floor(profileCredits))
              : 1,
          );
        }

        const { data: exclusiveData, error: exclusiveError } = await supabase
          .from("exclusive_avatars")
          .select("avatar")
          .eq("login_code", loginCode);

        if (!exclusiveError && isMounted) {
          setExclusiveAvatars(
            Array.isArray(exclusiveData)
              ? exclusiveData.map((row) => row.avatar)
              : [],
          );
        }

        const { data: premiumUnlocks, error: premiumUnlocksError } =
          await supabase
            .from("premium_avatar_unlocks")
            .select("avatar")
            .eq("login_code", loginCode);

        if (!premiumUnlocksError && isMounted) {
          const unlocks = Array.isArray(premiumUnlocks)
            ? premiumUnlocks.map((row) => row.avatar)
            : [];
          setUnlockedPremiumAvatars(unlocks);
          setPremiumClaimedCount(unlocks.length);
          setHasLoadedPremiumCredits(true);
        }
      } catch (error) {
        console.error(error);
        if (isMounted) {
          setIsPremiumPlayer(false);
          setExclusiveAvatars([]);
          setUnlockedPremiumAvatars([]);
          setPremiumClaimedCount(0);
          setPremiumClaimCredits(1);
          setHasLoadedPremiumCredits(true);
        }
      }
    };

    loadPlayerEntitlements();
    return () => {
      isMounted = false;
    };
  }, [currentParticipant?.login_code]);

  useEffect(() => {
    setUnlockedPremiumAvatars([]);
    setPremiumClaimedCount(0);
    setPremiumClaimCredits(1);
    setHasLoadedPremiumCredits(false);
    setWelcomePremiumOptions([]);
    setShowWelcomePremiumGrid(false);
    setPendingWelcomePremiumAvatar(null);
    setWelcomePremiumError(null);
  }, [loggedUsername]);

  useEffect(() => {
    let isMounted = true;
    const loadWelcomePremiumStatus = async () => {
      if (!loggedUsername || isSpectator) {
        if (isMounted) {
          setShowWelcomePremiumGrid(false);
          setWelcomePremiumOptions([]);
          setWelcomePremiumError(null);
          setPendingWelcomePremiumAvatar(null);
        }
        return;
      }

      setIsLoadingWelcomePremium(true);
      setWelcomePremiumError(null);
      try {
        const response = await fetch(
          `/api/premium-avatars/welcome-status?loginCode=${encodeURIComponent(
            loggedUsername.trim().toUpperCase(),
          )}`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error("welcome_status_failed");
        }
        if (!isMounted) return;

        const claimedCount = Number(data?.claimedCount ?? 0);
        const claimCredits = Number(data?.claimCredits ?? 1);
        const remainingClaims = Number(
          data?.remainingClaims ?? claimCredits - claimedCount,
        );
        const unlocked = Array.isArray(data?.unlockedAvatars)
          ? data.unlockedAvatars
          : [];
        const available = Array.isArray(data?.availableAvatars)
          ? data.availableAvatars
          : [];

        setPremiumClaimedCount(claimedCount);
        setPremiumClaimCredits(
          Number.isFinite(claimCredits)
            ? Math.max(0, Math.floor(claimCredits))
            : 1,
        );
        setUnlockedPremiumAvatars(unlocked);
        setWelcomePremiumOptions(available);
        setShowWelcomePremiumGrid(
          Boolean(data?.shouldPrompt) &&
            available.length > 0 &&
            Number.isFinite(remainingClaims) &&
            remainingClaims > 0,
        );
      } catch (error) {
        console.error(error);
        if (isMounted) {
          setWelcomePremiumOptions([]);
          setShowWelcomePremiumGrid(false);
          setPendingWelcomePremiumAvatar(null);
        }
      } finally {
        if (isMounted) {
          setIsLoadingWelcomePremium(false);
        }
      }
    };

    loadWelcomePremiumStatus();
    return () => {
      isMounted = false;
    };
  }, [loggedUsername, isSpectator, currentParticipantId, race?.id]);

  const handleWelcomePremiumSelect = (avatar: string) => {
    if (!avatar || isClaimingWelcomePremium) return;
    setWelcomePremiumError(null);
    setPendingWelcomePremiumAvatar(avatar);
  };

  const handleWelcomePremiumClaim = async (avatar: string) => {
    if (!loggedUsername || !avatar || isClaimingWelcomePremium) return;

    setIsClaimingWelcomePremium(true);
    setWelcomePremiumError(null);

    try {
      const response = await fetch("/api/premium-avatars/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loginCode: loggedUsername.trim().toUpperCase(),
          avatar,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok && data?.status !== "already_claimed") {
        throw new Error("welcome_claim_failed");
      }

      if (data?.status === "claimed" || data?.status === "already_claimed") {
        const nextUnlocked = Array.from(
          new Set([...unlockedPremiumAvatars, avatar]),
        );
        setUnlockedPremiumAvatars(nextUnlocked);
        setPremiumClaimedCount(nextUnlocked.length);
        setPremiumClaimCredits((prev) => Math.max(prev, nextUnlocked.length));
        setShowWelcomePremiumGrid(false);
        setPendingWelcomePremiumAvatar(null);
        await updateAvatar(avatar);
      }
    } catch (error) {
      console.error(error);
      setPendingWelcomePremiumAvatar(null);
      setWelcomePremiumError(tx("welcome_premium_error"));
    } finally {
      setIsClaimingWelcomePremium(false);
    }
  };

  const handleWelcomePremiumChooseLater = () => {
    if (isClaimingWelcomePremium) return;
    setWelcomePremiumError(null);
    setPendingWelcomePremiumAvatar(null);
    setShowWelcomePremiumGrid(false);
  };

  const handleWelcomePremiumCancelConfirm = () => {
    if (isClaimingWelcomePremium) return;
    setPendingWelcomePremiumAvatar(null);
  };

  useEffect(() => {
    if (race?.room_code === roomCode && race.is_active && (isSpectator || currentParticipantId)) {
      rememberRoom(loggedUsername, { code: roomCode, spectator: isSpectator });
    }
  }, [race?.room_code, race?.is_active, roomCode, currentParticipantId, isSpectator, loggedUsername]);

  const retryRoom = () => {
    if (!race || race.room_code !== roomCode) setLoading(true);
    void loadRoomData();
  };

  if (loading) return <LoadingScreen />;
  if (!race || race.room_code !== roomCode) {
    return <RoomUnavailable roomCode={roomCode} missing={loadError === "missing"} onRetry={retryRoom} />;
  }

  const maxScore = Math.max(...participants.map((p) => p.items_eaten), 0);

  const totalItemsEaten = participants.reduce(
    (acc, p) => acc + p.items_eaten,
    0,
  );

  if (!race.is_active) {
    return (
      <HallOfFame
        race={race}
        participants={participants}
        maxScore={maxScore}
        getItemLabel={getItemLabel}
        onHome={() => router.push("/")}
        currentParticipantId={currentParticipantId}
        onReopenRace={loadRoomData}
      />
    );
  }

  const handleJoinFromInvite = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(`rodizio-join-prompt-${roomCode}`, "1");
    }
    setNeedsJoinPrompt(false);
    loadRoomData();
  };

  // --- ALTERA????O AQUI: Se n??o estiver participando, mostra o novo componente ---
  if (!isSpectator && needsJoinPrompt && !currentParticipantId) {
    return (
      <JoinRoomViaLink
        race={race}
        roomCode={roomCode}
        onJoin={handleJoinFromInvite}
        onBack={() => router.push("/")}
      />
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-orange-50 via-background to-orange-100 dark:from-black dark:via-zinc-950 dark:to-[#12061a] p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] text-[15px] md:px-8 md:pt-8 md:text-base">
      <div className="mx-auto max-w-2xl space-y-6">
        <RoomHeader
          onExit={() => router.push("/")}
          onOpenAccountMenu={loggedUsername ? toggleAccountOverlay : undefined}
          accountPill={
            loggedUsername ? (
              <button
                type="button"
                onClick={toggleAccountOverlay}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-background/90 px-3 text-xs font-bold text-foreground shadow-sm backdrop-blur transition hover:bg-accent/30 whitespace-nowrap"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                {formatAccountLabel(loggedUsername)}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAccountFlow("login");
                  setShowConnectOverlay(true);
                  setAccountStatus(null);
                }}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-background/90 px-3 text-xs font-bold text-foreground shadow-sm backdrop-blur transition hover:bg-accent/30"
              >
                <UserPlus className="h-4 w-4 text-muted-foreground" />
                {t.account.connect_pill}
              </button>
            )
          }
        />

        {/* Room Info, etc. (C??digo original mantido abaixo) */}
        <RoomInfo
          race={race}
          participantsCount={participants.length}
          totalItems={totalItemsEaten}
          roomCode={roomCode}
          copied={copied}
          onCopyCode={handleCopyCode}
          onOpenQrCode={handleOpenQrPage}
        />
        {loadError === "connection" && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
            <p>{t.room.room_load_note}</p>
            <Button type="button" variant="outline" size="sm" onClick={retryRoom}>{t.room.retry}</Button>
          </div>
        )}

        {/* Bot??o de Encerrar (Apenas VIP) */}
        {currentParticipant?.is_vip ? (
          <div className="flex justify-center">
            <div className="relative flex w-full gap-2">
              <Button
                variant="outline"
                className="flex-1 rounded-xl font-bold shadow-lg cursor-pointer transition-all hover:scale-105"
                onClick={() => setShowManageMenu((prev) => !prev)}
              >
                {t.room.manage_players ?? "Gerenciar jogadores"}
                <Menu className="ml-2 h-4 w-4" />
              </Button>
              <Button
                variant="destructive"
                className="flex-1 rounded-xl font-bold shadow-lg shadow-destructive/20 cursor-pointer transition-all hover:scale-105"
                onClick={handleEndRace}
                disabled={isEnding}
              >
                {isEnding ? t.room.ending : t.room.end_race}
                <CircleX className="ml-2 h-4 w-4" />
              </Button>
              {showManageMenu && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-30"
                    onClick={() => setShowManageMenu(false)}
                    aria-label="Close"
                  />
                  <div className="absolute left-0 right-0 top-full z-40 mt-2 w-full rounded-2xl border border-muted/60 bg-background/95 p-3 shadow-xl">
                    <p className="px-1 pb-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      {t.common.players ?? "Jogadores"}
                    </p>
                    <div className="max-h-64 overflow-auto space-y-1">
                      {participants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg px-2 py-1 text-xs"
                        >
                          <span className="font-semibold truncate">
                            {p.name}
                          </span>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 px-2 text-[10px] font-black uppercase"
                            onClick={() => {
                              setShowManageMenu(false);
                              setRemoveTarget(p);
                            }}
                            disabled={p.id === currentParticipantId}
                          >
                            {t.room.remove_player ?? "Remover"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <p className="text-xs font-semibold text-primary/80">
              {t.room.vip_only_end}
            </p>
          </div>
        )}

        {/* Sele????o de Time */}
        {race.is_team_mode &&
          currentParticipant &&
          !currentParticipant.team && (
            <TeamSelection
              onUpdateTeam={updateTeam}
              isUpdating={isUpdatingAvatar}
            />
          )}

        {/* Progresso Pessoal (Controle principal) */}
        {currentParticipant && (
          <PersonalProgress
            participant={currentParticipant}
            getItemLabel={getItemLabel}
            onUpdateCount={handleUpdateCount}
            onUpdateAvatar={updateAvatar}
            onUpdateName={handleUpdateName}
            nameStatus={nameStatus}
            isUpdatingName={isUpdatingName}
            isUpdatingAvatar={isUpdatingAvatar}
            isAddCooldown={isAddCooldownActive}
            isUploadingPhoto={isUploadingPhoto}
            photoSendStatus={photoSendStatus}
            photoModeEnabled={isPhotoModeEnabled}
            photoRequired={isPhotoRequired}
            addCooldownMs={addCooldownMs}
            onPhotoIncrement={handlePhotoIncrement}
            isLoggedIn={!!loggedUsername}
            isPremium={isPremiumPlayer}
            unlockedPremiumAvatars={unlockedPremiumAvatars}
            exclusiveAvatars={exclusiveAvatars}
          />
        )}

        {showWelcomePremiumGrid && (
          <div className="fixed inset-0 z-[70] bg-black/70 p-4">
            <div className="mx-auto flex h-full w-full max-w-2xl items-center justify-center">
              <div className="relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl border border-muted/60 bg-background/95 shadow-2xl">
                <div className="space-y-1 border-b border-muted/50 bg-background/95 p-5">
                  <h2 className="text-xl font-black">
                    {tx("welcome_premium_title")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {tx("welcome_premium_claimed_prefix")}:{" "}
                    {premiumClaimedCount}/{premiumClaimCredits}
                  </p>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-5 pt-4">
                  {isLoadingWelcomePremium ? (
                    <p className="text-sm text-muted-foreground">
                      {t.common.loading}
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                      {welcomePremiumOptions.map((avatar) => (
                        <button
                          key={avatar}
                          type="button"
                          className="rounded-xl border border-muted/60 bg-card/70 p-2 transition hover:border-primary"
                          onClick={() => handleWelcomePremiumSelect(avatar)}
                          disabled={isClaimingWelcomePremium}
                        >
                          <img
                            src={`/avatars/${avatar}`}
                            alt={avatar}
                            className="mx-auto h-16 w-16 object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {welcomePremiumError && (
                    <p className="mt-3 text-xs text-destructive">
                      {welcomePremiumError}
                    </p>
                  )}
                </div>

                <div className="border-t border-muted/50 p-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleWelcomePremiumChooseLater}
                    disabled={isClaimingWelcomePremium}
                  >
                    {tx("welcome_premium_choose_later")}
                  </Button>
                </div>

                {pendingWelcomePremiumAvatar && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 p-4">
                    <div className="w-full max-w-sm rounded-xl border border-muted/60 bg-background p-4 shadow-2xl">
                      <h3 className="text-sm font-black uppercase tracking-wide">
                        {tx("welcome_premium_confirm_title")}
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {tx("welcome_premium_confirm_message")}
                      </p>
                      <div className="mt-3 flex justify-center">
                        <img
                          src={`/avatars/${pendingWelcomePremiumAvatar}`}
                          alt=""
                          className="h-24 w-24 rounded-lg border border-muted/60 bg-card/70 p-2 object-contain"
                        />
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleWelcomePremiumCancelConfirm}
                          disabled={isClaimingWelcomePremium}
                        >
                          {tx("welcome_premium_confirm_cancel")}
                        </Button>
                        <Button
                          type="button"
                          onClick={() =>
                            handleWelcomePremiumClaim(
                              pendingWelcomePremiumAvatar,
                            )
                          }
                          disabled={isClaimingWelcomePremium}
                        >
                          {tx("welcome_premium_confirm_unlock")}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {hasPhotoTimeline && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-muted/60 bg-background/70 p-1">
            <button
              type="button"
              onClick={() => setRaceView("live")}
              className={`rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest transition ${
                raceView === "live"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.room.live_race}
            </button>
            <button
              type="button"
              onClick={() => setRaceView("photos")}
              className={`rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-widest transition ${
                raceView === "photos"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.room.photo_feed}
            </button>
          </div>
        )}

        {hasPhotoTimeline && raceView === "photos" ? (
          <div className="rounded-2xl border border-muted/60 bg-background/70 p-4 shadow-sm">
            <PhotoFeed
              race={race}
              currentParticipantId={currentParticipantId}
            />
          </div>
        ) : (
          <>
            {participants.length === 1 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 space-y-4 rounded-xl border-2 border-dashed border-muted/60 bg-muted/5 text-center animate-in fade-in zoom-in duration-500">
                <div className="flex items-center gap-2 rounded-2xl border border-muted/60 bg-background/60 px-3 py-2 shadow-sm">
                  <div className="text-right leading-none">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      {t.common.room}
                    </p>
                    <p className="font-mono font-bold text-lg leading-none">
                      {roomCode}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleCopyCode}
                    aria-label={copied ? t.common.copied : t.room.copy_link}
                    className="h-9 w-9 rounded-xl border border-muted/50 bg-background/80 hover:cursor-pointer"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleOpenQrPage}
                    className="h-9 w-9 rounded-xl border border-muted/50 bg-background/80 hover:cursor-pointer"
                    aria-label={
                      language === "en"
                        ? "Open room QR code"
                        : language === "es"
                          ? "Abrir QR de la sala"
                          : language === "fr"
                            ? "Ouvrir le QR de la salle"
                            : "Abrir QR da sala"
                    }
                    title={
                      language === "en"
                        ? "Open room QR code"
                        : language === "es"
                          ? "Abrir QR de la sala"
                          : language === "fr"
                            ? "Ouvrir le QR de la salle"
                            : "Abrir QR da sala"
                    }
                  >
                    <QrCode className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-lg text-foreground">
                    {t.room.waiting_participants}
                  </h2>
                  <p className="text-xs text-muted-foreground max-w-[280px] mx-auto">
                    {t.room.share_invite_help}
                  </p>
                </div>
              </div>
            ) : participants.length >= 2 ? (
              <RaceTrack
                participants={participants}
                isTeamMode={race.is_team_mode}
                viewerLoginCode={loggedUsername}
              />
            ) : null}

            <RankingSection
              race={race}
              participants={participants}
              currentParticipantId={currentParticipantId}
              getItemLabel={getItemLabel}
            />
          </>
        )}
      </div>

      {currentParticipant && (
        <div className="fixed right-6 flex flex-col items-end gap-2 pb-[env(safe-area-inset-bottom)] bottom-6 z-50">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handlePhotoSelected}
          />
          <Button
            size="icon"
            className={`relative h-14 w-14 overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/90 via-primary to-primary/85 text-primary-foreground shadow-[0_16px_35px_rgba(0,0,0,0.22)] backdrop-blur transition-all duration-200 hover:scale-105 active:scale-95 ${
              isAddCooldownActive || isUploadingPhoto
                ? "opacity-50 grayscale"
                : ""
            }`}
            onClick={(event) =>
              isPhotoRequired
                ? handlePhotoIncrement(currentParticipant.id, event)
                : handleUpdateCount(currentParticipant.id, 1, event)
            }
            aria-label={`+1 · ${isPhotoRequired ? t.room.add_item_with_photo : t.room.add_item}`}
            disabled={isUploadingPhoto}
          >
            {isAddCooldownActive && (
              <span
                className="pointer-events-none absolute inset-0 bg-white/20 cooldown-fill"
                style={{ "--cooldown-duration": `${addCooldownMs}ms` }}
              />
            )}
            {isPhotoRequired ? (
              <div className="relative z-10 flex flex-col items-center leading-none">
                <Camera className="h-5 w-5" />
                <span className="text-[10px] font-black">+1</span>
              </div>
            ) : (
              <span className="relative z-10 text-lg font-black leading-none">
                +1
              </span>
            )}
          </Button>
        </div>
      )}

      <div className="fixed left-4 bottom-4 sm:left-6 sm:bottom-6 pb-[env(safe-area-inset-bottom)] z-40">
        <Button
          variant="outline"
          onClick={handleExit}
          className="rounded-xl font-semibold gap-2 shadow-sm bg-background/90 backdrop-blur"
        >
          <ChevronLeft className="h-4 w-4" />
          {t.common.exit}
        </Button>
      </div>

      {/* OVERLAYS E MODAIS (Settings, Logout, etc) */}
      {removeTarget && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setRemoveTarget(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-sm space-y-4 rounded-2xl border border-muted/60 bg-background/95 p-5 shadow-xl">
              <div className="space-y-1 text-center">
                <h2 className="text-lg font-bold">
                  {t.room.confirm_remove_title ?? "Remover jogador?"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {(
                    t.room.confirm_remove_desc ??
                    "Tem certeza que deseja remover {name} da corrida?"
                  ).replace("{name}", removeTarget.name)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setRemoveTarget(null)}
                  disabled={isRemovingPlayer}
                >
                  {t.room.cancel}
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleRemovePlayer}
                  disabled={isRemovingPlayer}
                >
                  {t.room.remove_player ?? "Remover"}
                </Button>
              </div>
            </Card>
          </div>
        </>
      )}
      {!loggedUsername && showConnectOverlay && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
            onClick={closeConnectOverlay}
          />
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
            <Card className="w-full max-w-sm space-y-4 rounded-2xl border border-muted/60 bg-background/95 p-5 shadow-xl">
              <div className="space-y-1 text-center">
                <h2 className="text-lg font-bold">{t.account.connect_title}</h2>
                <p className="text-sm text-muted-foreground">
                  {t.account.connect_description}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/40 p-1 text-xs font-bold uppercase">
                <button
                  type="button"
                  className={`rounded-lg py-2 transition ${
                    accountFlow === "login"
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => {
                    setAccountFlow("login");
                    setAccountStatus(null);
                    setAccountConfirmPassword("");
                    setAccountAcceptTerms(false);
                    setAccountUsernameAvailability(null);
                  }}
                >
                  {t.account.login_tab}
                </button>
                <button
                  type="button"
                  className={`rounded-lg py-2 transition ${
                    accountFlow === "create"
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => {
                    setAccountFlow("create");
                    setAccountStatus(null);
                    setAccountConfirmPassword("");
                    setAccountAcceptTerms(false);
                  }}
                >
                  {t.account.create_tab}
                </button>
              </div>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>{t.account.username_label}</Label>
                  <Input
                    value={accountUsername}
                    onChange={(event) => {
                      setAccountUsername(
                        sanitizeAlphanumeric(event.target.value),
                      );
                      setAccountStatus(null);
                    }}
                    placeholder={t.account.username_placeholder}
                    maxLength={20}
                  />
                  {accountUsernameAvailability && (
                    <p
                      className={`text-xs font-semibold ${
                        accountUsernameAvailability === "available"
                          ? "text-emerald-600"
                          : accountUsernameAvailability === "unavailable"
                            ? "text-destructive"
                            : "text-muted-foreground"
                      }`}
                    >
                      {accountUsernameAvailability === "checking"
                        ? t.account.username_checking
                        : accountUsernameAvailability === "available"
                          ? t.account.username_available
                          : t.account.username_not_available}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{t.account.password_label}</Label>
                  <Input
                    type="password"
                    value={accountPassword}
                    onChange={(event) => setAccountPassword(event.target.value)}
                    placeholder={t.account.password_placeholder}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter") return;
                      if (accountFlow === "login") {
                        handleConnectLogin();
                      } else {
                        handleConnectCreate();
                      }
                    }}
                  />
                </div>
                {accountFlow === "create" && (
                  <>
                    <div className="space-y-2">
                      <Label>{t.account.create_confirm_password_label}</Label>
                      <Input
                        type="password"
                        value={accountConfirmPassword}
                        onChange={(event) =>
                          setAccountConfirmPassword(event.target.value)
                        }
                        placeholder={
                          t.account.create_confirm_password_placeholder
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") handleConnectCreate();
                        }}
                      />
                    </div>
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <input
                        id="room-account-terms"
                        type="checkbox"
                        className="mt-0.5 h-4 w-4"
                        checked={accountAcceptTerms}
                        onChange={(event) =>
                          setAccountAcceptTerms(event.target.checked)
                        }
                      />
                      <label
                        htmlFor="room-account-terms"
                        className="leading-tight"
                      >
                        {t.common.terms_pre_link}
                        <a
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-primary"
                        >
                          {t.common.terms_link}
                        </a>
                        {t.common.privacy_connector}
                        <a
                          href="/privacy"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-primary"
                        >
                          {t.common.privacy_link}
                        </a>
                        {t.common.terms_post_link}
                      </label>
                    </div>
                  </>
                )}
                {accountStatus && (
                  <p className="text-xs text-destructive">{accountStatus}</p>
                )}
                <Button
                  className="w-full"
                  disabled={
                    accountLoading ||
                    !accountUsername.trim() ||
                    !accountPassword.trim() ||
                    (accountFlow === "create" &&
                      (accountUsernameAvailability === "unavailable" ||
                        !accountConfirmPassword.trim() ||
                        !accountAcceptTerms))
                  }
                  onClick={
                    accountFlow === "login"
                      ? handleConnectLogin
                      : handleConnectCreate
                  }
                >
                  {accountLoading
                    ? t.common.loading
                    : accountFlow === "login"
                      ? t.account.login_btn
                      : t.account.create_btn}
                </Button>
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={closeConnectOverlay}
                >
                  {t.common.back}
                </Button>
              </div>
            </Card>
          </div>
        </>
      )}

      {loggedUsername && (
        <AccountMenuOverlay
          invitationCode={invitationCode}
          open={showAccountOverlay}
          onClose={toggleAccountOverlay}
          labels={{
            addToHome: t.common.add_to_home,
            back: t.common.back,
            changePassword: t.account.change_password,
            claimPromptLabel: tx("claim_prompt_label"),
            claimPromptPlaceholder: tx("claim_prompt_placeholder"),
            claimSubmit: "OK",
            confirmPassword: t.account.confirm_password,
            currentPassword: t.account.current_password,
            loading: t.common.loading,
            logout: t.account.logout,
            manageCodes: t.account.manage_codes,
            newPassword: t.account.new_password,
            recoveryEmailLabel: tx("recovery_email_label"),
            recoveryEmailPlaceholder: tx("recovery_email_placeholder"),
            registerAvatar: t.account.register_avatar,
            save: tx("save_btn"),
            update: tx("update_btn"),
            updatePassword: t.account.update_password,
            updatingPassword: t.account.updating,
            premiumCreditsAvailable: tx("premium_credits_available").replace("{count}", String(Math.max(premiumClaimCredits - premiumClaimedCount, 0))),
            invitationCodeLabel: tx("invitation_code_label"),
          }}
          showPasswordForm={showPasswordForm}
          onTogglePasswordForm={() => {
            setShowPasswordForm((prev) => !prev);
            setPasswordStatus(null);
          }}
          showClaimForm={showClaimForm}
          onToggleClaimForm={() => {
            setShowClaimForm((prev) => !prev);
            setClaimStatus(null);
          }}
          onLogout={handleLogout}
          canManageCodes={!isLoadingPermissions && promoPermissions.length > 0}
          onManageCodes={() => {
            setShowAccountOverlay(false);
            router.push("/codigos-promocionais");
          }}
          showAddToHome={isIosDevice && !isStandalone}
          onAddToHome={() => setShowAddToHomeHelp(true)}
          notificationSection={
            loggedUsername ? (
              <AccountNotificationSettings loginCode={loggedUsername} />
            ) : null
          }
          recoveryEmail={{
            value: recoveryEmailInput,
            onChange: setRecoveryEmailInput,
            onSave: handleSaveRecoveryEmail,
            isSaving: isSavingRecoveryEmail,
            hasSaved: !!savedRecoveryEmail,
            status: recoveryEmailStatus,
          }}
          claim={{
            value: claimCode,
            onChange: setClaimCode,
            onSubmit: handleClaimExclusiveAvatar,
            isSubmitting: isClaiming,
            status: claimStatus,
          }}
          password={{
            current: currentPassword,
            onCurrentChange: setCurrentPassword,
            newPassword,
            onNewChange: setNewPassword,
            confirm: confirmNewPassword,
            onConfirmChange: setConfirmNewPassword,
            onSubmit: handleChangePassword,
            isSubmitting: isUpdatingPassword,
            status: passwordStatus,
          }}
        />
      )}

      {/* TOASTS E MODAIS AUXILIARES */}
      {cooldownToast && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-full bg-amber-100 px-4 py-2 text-center text-sm font-semibold leading-snug text-amber-800 shadow-sm md:text-[11px]"
          style={{ left: cooldownToast.x, top: cooldownToast.y }}
        >
          {cooldownToast.text}
        </div>
      )}

      {showPasswordSuccess && (
        <>
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <div className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-muted/60 bg-background/95 p-4 text-center shadow-xl backdrop-blur">
            <p className="text-sm font-semibold text-foreground">
              Senha trocada com sucesso
            </p>
            <Button
              className="mt-3 w-full h-10 rounded-xl font-bold"
              onClick={() => setShowPasswordSuccess(false)}
            >
              OK
            </Button>
          </div>
        </>
      )}

      {showEndRaceToast && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" />
          <div className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-muted/60 bg-background/95 p-4 shadow-xl backdrop-blur-sm">
            <p className="text-sm font-semibold text-foreground">
              {t.room.confirm_end_title}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {t.room.confirm_end_desc}
            </p>
            <div className="mt-3 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setShowEndRaceToast(false)}
                disabled={isEnding}
              >
                <ChevronLeft className="mr-2 h-4 w-4" />
                {t.room.cancel}
              </Button>
              <Button
                variant="destructive"
                onClick={confirmEndRace}
                disabled={isEnding}
              >
                {isEnding ? t.room.ending : t.room.confirm}
                <CircleX className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {showAddToHomeHelp && (
        <>
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <div className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-muted/60 bg-background/95 p-4 text-center shadow-xl backdrop-blur">
            <p className="text-sm font-semibold text-foreground">
              {t.common.add_to_home_title}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {t.common.add_to_home_steps}
            </p>
            <Button
              className="mt-3 w-full h-10 rounded-xl font-bold"
              onClick={() => setShowAddToHomeHelp(false)}
            >
              OK
            </Button>
          </div>
        </>
      )}
    </main>
  );
}
