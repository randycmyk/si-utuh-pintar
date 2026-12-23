import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DialogPanel } from './components/DialogPanel';
import {
  BackExitConfirmModal,
  CelebrationModal,
  EvoGalleryModal,
  ExitSummaryModal,
  LearningCardModal,
  NewGameConfirmModal,
  NpcChatModal,
  NpcChatSession,
  PauseModal,
  ShopModal,
  WorldQuestsModal,
} from './components/Modals';
import { SplashScreen } from './components/SplashScreen';
import { TopHud } from './components/TopHud';
import { WardrobeModal } from './components/WardrobeModal';
import { WorldMapModal } from './components/WorldMapModal';
import {
  UntilSpeechBubbleData,
  WorldViewport,
  WorldViewportHandle,
} from './components/WorldViewport';
import {
  getHouseInteriorDef,
  getHouseProfileSignature,
  sanitizeHouseProfile,
} from './data/houseProfiles';
import { getNextActiveMission, toMissionSet } from './data/missions';
import {
  computeRankFromMainMissions,
  DAILY_MAIN_MISSION_LIMIT,
  getRegionById,
  getTimeUntilDailyReset,
  isDailyMainMissionLimitReached,
  MAX_MAIN_MISSIONS,
} from './data/regions';
import { sanitizeStarterFields } from './data/starterAvatar';
import { getUntilTouchReaction } from './data/untilReactions';
import {
  ANIMALS_META,
  CARRY_ITEMS,
  getBuildingById,
  getHomeFamilySession,
  getRoamingNpcSession,
  INTERIOR_ROOMS,
  VEHICLES,
  WORLD_QUESTS,
} from './data/world';
import { useDailyPlaytime } from './hooks/useDailyPlaytime';
import {
  type LocalWorldTransformSample,
  type PlayerChatMessage,
  useMultiplayerWorldSync,
} from './hooks/useMultiplayerWorldSync';
import { getCompactRoomLabel } from './lib/supabaseClient';
import {
  type ActivePlayerChatBubbleData,
  CHAT_BUBBLE_DURATION_MS,
} from './three/chatBubble';
import type { RankForcefieldGateDef } from './three/tieredWorld';
import {
  ActiveHouseView,
  CelebrationData,
  EquippedLoadout,
  InteractTarget,
  LearningCardData,
  MainMissionDef,
  MultiplayerConfig,
  PersistedGameState,
  PlayerId,
  RANKS,
  RIVER,
  SHOP_CATALOG,
  UNTIL_META,
  ScreenState,
  ShopItemId,
  VehicleId,
  WORLD_H,
  WorldQuestId,
  WorldRegionId,
} from './types/game';
import { AudioMgr, VoiceMgr } from './utils/audio';
import {
  type ChatVoiceLang,
  speakProximityPlayerChat,
} from './utils/chatFilter';
import { applyCoinMultiplier, computeActiveBuffs } from './utils/buffs';
import { enterAppFullscreen } from './utils/fullscreen';
import {
  formatPlayerText,
  getLocalPlayer,
  getLocalPlayerHome,
  getLocalPlayerHouseProfile,
  getTodayStr,
  hasSavedProgress,
  loadState,
  pickupWorldItemForPlayer,
  reconcileRankProgress,
  recordFamilyTalk,
  recordPlayerHomeVisit,
  releaseHeldItemForPlayer,
  resetSavedState,
  sanitizeMultiplayerConfig,
  savePlayerIdentity,
  saveState,
  withUpdatedPlayer,
} from './utils/storage';

const HISTORY_GUARD_STATE = { siUtuhPintarGuard: true };

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('SPLASH');
  const [hasSavedData, setHasSavedData] = useState<boolean>(() => hasSavedProgress());
  const [gameState, setGameState] = useState<PersistedGameState>(() => loadState());
  const [sessionCoinsEarned, setSessionCoinsEarned] = useState(0);

  // Modals & Overlays
  const [pauseOpen, setPauseOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [evoOpen, setEvoOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [worldQuestsOpen, setWorldQuestsOpen] = useState(false);
  const [learningCard, setLearningCard] = useState<LearningCardData | null>(null);
  const [activeNpcChat, setActiveNpcChat] = useState<NpcChatSession | null>(null);
  const activeNpcChatRef = useRef<NpcChatSession | null>(null);
  activeNpcChatRef.current = activeNpcChat;
  const [exitSummaryOpen, setExitSummaryOpen] = useState(false);
  const [newGameConfirmOpen, setNewGameConfirmOpen] = useState(false);
  const [backConfirmOpen, setBackConfirmOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);

  // Active Mission Dialog (driven by 100% unique uncompleted mission — zero modulo recycling)
  const [dialogOpen, setDialogOpen] = useState(false);
  const completeMainMissionRef = useRef<((missionOverride?: MainMissionDef) => void) | null>(null);
  const triggerActionMissionRef = useRef<((mission: MainMissionDef) => void) | null>(null);

  // Toast, Auto-saved indicator & Direct-Tap Until Speech Bubble
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [untilBubble, setUntilBubble] = useState<UntilSpeechBubbleData | null>(null);
  const [activeHouseView, setActiveHouseView] = useState<ActiveHouseView>(() => {
    const lp = getLocalPlayer(gameState);
    return {
      ownerId: gameState.localPlayerId,
      displayName: lp.displayName,
      plotIndex: 0,
      rankIndex: gameState.rankIndex,
      houseProfile: getLocalPlayerHouseProfile(gameState),
      isOwnHouse: true,
    };
  });
  const activeHouseViewRef = useRef<ActiveHouseView>(activeHouseView);
  activeHouseViewRef.current = activeHouseView;

  // Keep activeHouseView synced when local player renames or upgrades house level/profile
  useEffect(() => {
    const lp = getLocalPlayer(gameState);
    const localProfile = getLocalPlayerHouseProfile(gameState);
    const localSig = getHouseProfileSignature(localProfile);
    setActiveHouseView((prev) => {
      if (!prev.isOwnHouse) return prev;
      if (
        prev.ownerId === gameState.localPlayerId &&
        prev.displayName === lp.displayName &&
        prev.rankIndex === gameState.rankIndex &&
        getHouseProfileSignature(prev.houseProfile) === localSig
      ) {
        return prev;
      }
      return {
        ...prev,
        ownerId: gameState.localPlayerId,
        displayName: lp.displayName,
        rankIndex: gameState.rankIndex,
        houseProfile: localProfile,
      };
    });
  }, [gameState]);

  const untilBubbleTimerRef = useRef<number | null>(null);

  // Realtime Multiplayer transform bridge & Supabase Channel sync (active only when playing in Multiplayer mode)
  const localTransformRef = useRef<LocalWorldTransformSample>({
    x: 0,
    y: 0,
    z: 0,
    rotationY: 0,
    isMoving: false,
    actionState: 'idle',
    ready: false,
  });

  // Bilingual Push-to-Talk Voice-to-Chat + Proximity TTS state
  const [chatMessages, setChatMessages] = useState<PlayerChatMessage[]>([]);
  const [voiceLang, setVoiceLang] = useState<ChatVoiceLang>(() => {
    try {
      return window.localStorage.getItem('siutuh_chat_voice_lang') === 'en-US'
        ? 'en-US'
        : 'id-ID';
    } catch {
      return 'id-ID';
    }
  });
  const [chatTtsEnabled, setChatTtsEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('siutuh_chat_tts_enabled');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const chatTtsEnabledRef = useRef(chatTtsEnabled);
  chatTtsEnabledRef.current = chatTtsEnabled;
  const dialogOpenRef = useRef(dialogOpen);
  dialogOpenRef.current = dialogOpen;
  const activeChatBubblesRef = useRef<Map<PlayerId, ActivePlayerChatBubbleData>>(new Map());
  const remotePlayersLookupRef = useRef<Map<PlayerId, { x: number; y: number; z: number }>>(
    new Map(),
  );

  const handleIncomingPlayerChat = useCallback((msg: PlayerChatMessage) => {
    setChatMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      const next = [...prev, msg];
      return next.length > 40 ? next.slice(next.length - 40) : next;
    });

    // Show floating 3D chat bubble above sender's head for 5 seconds
    activeChatBubblesRef.current.set(msg.playerId, {
      id: msg.id,
      displayName: msg.displayName,
      text: msg.text,
      lang: msg.lang,
      isVoice: msg.isVoice,
      expiresAt: Date.now() + CHAT_BUBBLE_DURATION_MS,
    });

    // Proximity Text-to-Speech when ON and sender is within 80 world units
    if (chatTtsEnabledRef.current && !dialogOpenRef.current) {
      const localT = localTransformRef.current;
      const liveRemote = remotePlayersLookupRef.current.get(msg.playerId);
      const sx = liveRemote ? liveRemote.x : msg.x;
      const sy = liveRemote ? liveRemote.y : msg.y;
      const sz = liveRemote ? liveRemote.z : msg.z;
      const dist = localT.ready
        ? Math.hypot(localT.x - sx, localT.y - sy, localT.z - sz)
        : 0;
      if (dist < 80) {
        speakProximityPlayerChat(msg.text, msg.lang);
      }
    }
  }, []);

  const localPlayerForPlaytime = getLocalPlayer(gameState);
  const isDailyPlaytimeActive =
    screen === 'PLAYING' && !pauseOpen && !exitSummaryOpen && !backConfirmOpen;

  const {
    todayPlaySeconds,
    todayPlaySecondsRef,
    playDateRef,
    dbPlaytimeRecordsRef,
  } = useDailyPlaytime({
    isActive: isDailyPlaytimeActive,
    playerId: gameState.localPlayerId,
    displayName: localPlayerForPlaytime.displayName,
    rankIndex: gameState.rankIndex,
  });

  const {
    remotePlayersRef,
    localAssignedPlotIndexRef,
    onlineCount: onlinePlayerCount,
    connectionStatus: multiplayerStatus,
    sendPlayerChat,
  } = useMultiplayerWorldSync({
    enabled: screen === 'PLAYING' && gameState.multiplayer.mode === 'multiplayer',
    state: gameState,
    localTransformRef,
    localPlaySecondsRef: todayPlaySecondsRef,
    onPlayerChat: handleIncomingPlayerChat,
  });
  remotePlayersLookupRef.current = remotePlayersRef.current;

  const handleChangeVoiceLang = useCallback((nextLang: ChatVoiceLang) => {
    setVoiceLang(nextLang);
    try {
      window.localStorage.setItem('siutuh_chat_voice_lang', nextLang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleChatTts = useCallback(() => {
    setChatTtsEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('siutuh_chat_tts_enabled', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
      return next;
    });
  }, []);

  const handleSendSafePlayerChat = useCallback(
    (cleanText: string, lang: ChatVoiceLang, isVoice: boolean) => {
      const sentMsg = sendPlayerChat(cleanText, lang, isVoice);
      setChatMessages((prev) => {
        const next = [...prev, sentMsg];
        return next.length > 40 ? next.slice(next.length - 40) : next;
      });
      activeChatBubblesRef.current.set(sentMsg.playerId, {
        id: sentMsg.id,
        displayName: sentMsg.displayName,
        text: sentMsg.text,
        lang: sentMsg.lang,
        isVoice: sentMsg.isVoice,
        expiresAt: Date.now() + CHAT_BUBBLE_DURATION_MS,
      });

      // Live completion / Field Check trigger for Social "send_chat" unique missions
      const currSt = gameStateRef.current;
      if (!isDailyMainMissionLimitReached(currSt.dailyCount, currSt.dailyDate)) {
        const activeMain = getNextActiveMission(currSt.completedMissionIds ?? []);
        if (
          activeMain &&
          activeMain.actionKind === 'social_action' &&
          activeMain.socialConfig?.socialType === 'send_chat'
        ) {
          triggerActionMissionRef.current?.(activeMain);
        }
      }
    },
    [sendPlayerChat],
  );

  // Clear stale chat history & 3D bubbles cleanly when returning to Lobby or switching server/room
  useEffect(() => {
    if (screen !== 'PLAYING') {
      setChatMessages([]);
      activeChatBubblesRef.current.clear();
    }
  }, [
    screen,
    gameState.multiplayer.mode,
    gameState.multiplayer.serverId,
    gameState.multiplayer.privateRoomCode,
  ]);
  const lastUntilReactionKeyRef = useRef<string | undefined>(undefined);
  const [autoSavedVisible, setAutoSavedVisible] = useState(false);
  const autoSaveTimerRef = useRef<number | null>(null);
  const isFirstMountRef = useRef(true);

  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldViewportHandle | null>(null);

  const localPlayer = getLocalPlayer(gameState);

  const activeBuffs = useMemo(
    () => computeActiveBuffs(localPlayer.avatarAppearance, gameState.rankIndex),
    [localPlayer.avatarAppearance, gameState.rankIndex],
  );

  const isWorldPaused =
    pauseOpen ||
    shopOpen ||
    evoOpen ||
    worldMapOpen ||
    worldQuestsOpen ||
    learningCard !== null ||
    activeNpcChat !== null ||
    exitSummaryOpen ||
    backConfirmOpen ||
    celebration !== null;

  // Keep fresh refs for AudioMgr BGM loop & window event listeners
  const screenRef = useRef(screen);
  const pausedRef = useRef(isWorldPaused);
  const gameStateRef = useRef(gameState);
  screenRef.current = screen;
  pausedRef.current = isWorldPaused;
  gameStateRef.current = gameState;

  const showToast = useCallback((msg: string, duration = 2800) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, duration);
  }, []);

  const flashAutoSaved = useCallback(() => {
    setAutoSavedVisible(true);
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      setAutoSavedVisible(false);
      autoSaveTimerRef.current = null;
    }, 1500);
  }, []);

  const buildSnapshotWithLivePos = useCallback((): PersistedGameState => {
    const livePos = worldRef.current?.getPlayerPosition();
    const curr = gameStateRef.current;
    if (!livePos) return curr;
    const lp = getLocalPlayer(curr);
    const nextVehicles =
      lp.ridingVehicle && lp.currentZone === 'outside'
        ? {
            ...curr.vehiclePositions,
            [lp.ridingVehicle]: { x: livePos.x, y: livePos.y },
          }
        : curr.vehiclePositions;
    return withUpdatedPlayer(
      {
        ...curr,
        vehiclePositions: nextVehicles,
      },
      curr.localPlayerId,
      {
        x: livePos.x,
        y: livePos.y,
      },
    );
  }, []);

  const flushSaveNow = useCallback(
    (showIndicator = false): PersistedGameState => {
      const snapshot = buildSnapshotWithLivePos();
      const saved = saveState(snapshot);
      if (saved) {
        setHasSavedData(true);
        if (showIndicator && screenRef.current === 'PLAYING') {
          flashAutoSaved();
        }
      }
      return snapshot;
    },
    [buildSnapshotWithLivePos, flashAutoSaved],
  );

  // Silent background Auto-Save whenever gameState changes (no HUD toast spam when moving joystick)
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    const localP = getLocalPlayer(gameState);
    savePlayerIdentity({
      playerId: gameState.localPlayerId,
      displayName: localP.displayName,
      multiplayer: gameState.multiplayer,
      hasCreatedCharacter: Boolean(gameState.hasCreatedCharacter),
      starterAppearance: sanitizeStarterFields(localP.avatarAppearance),
    });
    const shouldPersistFullSave =
      screenRef.current === 'PLAYING' ||
      hasSavedData ||
      Boolean(gameState.hasCreatedCharacter) ||
      gameState.completedMainMissions > 0 ||
      gameState.coins > 0 ||
      gameState.ownedItems.length > 4;
    if (shouldPersistFullSave) {
      const saved = saveState(gameState);
      if (saved) {
        setHasSavedData(true);
      }
    }
  }, [gameState, hasSavedData]);

  // Always revalidate Rank, Stars, and Unlocked Regions from completedMainMissions on Main Lobby
  useEffect(() => {
    if (screen !== 'SPLASH') return;
    setGameState((prev) => {
      const reconciled = reconcileRankProgress(prev);
      if (
        reconciled.rankIndex === prev.rankIndex &&
        reconciled.star === prev.star &&
        reconciled.completedMainMissions === prev.completedMainMissions &&
        reconciled.currentRegion === prev.currentRegion &&
        reconciled.unlockedRegions.length === prev.unlockedRegions.length
      ) {
        return prev;
      }
      return reconciled;
    });
  }, [screen]);

  // Automatic local midnight rollover so tomorrow's 10 Main Missions unlock immediately without reload
  useEffect(() => {
    const checkDailyRollover = () => {
      const today = getTodayStr();
      if (gameStateRef.current.dailyDate === today) return;
      setGameState((prev) => {
        if (prev.dailyDate === today) return prev;
        return {
          ...prev,
          dailyDate: today,
          dailyCount: 0,
          dailyBonusClaimed: false,
          inspectedVocabIdsToday: [],
          lastPlayedDate: today,
        };
      });
      showToast('Hari baru dimulai! Kuota 10 Misi Utama hari ini sudah terbuka kembali!', 4200);
    };
    const timer = window.setInterval(checkDailyRollover, 30_000);
    window.addEventListener('focus', checkDailyRollover);
    document.addEventListener('visibilitychange', checkDailyRollover);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkDailyRollover);
      document.removeEventListener('visibilitychange', checkDailyRollover);
    };
  }, [showToast]);

  // Mobile Back button history trap + beforeunload / backgrounding auto-save protection
  useEffect(() => {
    const handlePopState = () => {
      if (screenRef.current !== 'PLAYING') return;
      try {
        window.history.pushState(HISTORY_GUARD_STATE, '', window.location.href);
      } catch {
        // Ignore history push restrictions
      }
      const snapshot = flushSaveNow(true);
      setGameState((prev) => {
        const prevLocal = getLocalPlayer(prev);
        if (prevLocal.x === snapshot.playerX && prevLocal.y === snapshot.playerY) return prev;
        return withUpdatedPlayer(prev, prev.localPlayerId, {
          x: snapshot.playerX,
          y: snapshot.playerY,
        });
      });
      setBackConfirmOpen(true);
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (screenRef.current !== 'PLAYING') return;
      flushSaveNow(false);
      e.preventDefault();
      e.returnValue = '';
    };

    const handleBackgroundSave = () => {
      if (screenRef.current !== 'PLAYING') return;
      flushSaveNow(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && screenRef.current === 'PLAYING') {
        flushSaveNow(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBackgroundSave);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBackgroundSave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushSaveNow]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      AudioMgr.stopFocusBGM();
      VoiceMgr.stop();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const awardBoostedCoins = useCallback(
    (baseAmount: number): number => {
      const finalAmount = applyCoinMultiplier(baseAmount, activeBuffs.coinBonusPct);
      setGameState((prev) => ({ ...prev, coins: prev.coins + finalAmount }));
      setSessionCoinsEarned((prev) => prev + finalAmount);
      return finalAmount;
    },
    [activeBuffs.coinBonusPct],
  );

  const handlePositionChange = useCallback((x: number, y: number) => {
    setGameState((prev) => {
      const lp = getLocalPlayer(prev);
      if (lp.x === x && lp.y === y) return prev;
      return withUpdatedPlayer(prev, prev.localPlayerId, { x, y });
    });
  }, []);

  const handleVehicleMove = useCallback((vehicleId: VehicleId, x: number, y: number) => {
    setGameState((prev) => {
      const existing = prev.vehiclePositions[vehicleId];
      if (existing.x === x && existing.y === y) return prev;
      return {
        ...prev,
        vehiclePositions: {
          ...prev.vehiclePositions,
          [vehicleId]: { x, y },
        },
      };
    });
  }, []);

  const completeWorldQuest = useCallback(
    (questId: WorldQuestId, consumeHeldItem = false) => {
      const curr = gameStateRef.current;
      if (curr.completedWorldQuests.includes(questId)) return false;
      const quest = WORLD_QUESTS.find((q) => q.id === questId);
      if (!quest) return false;

      const playerName = getLocalPlayer(curr).displayName;
      const reward = applyCoinMultiplier(quest.rewardCoins, activeBuffs.coinBonusPct);
      setGameState((prev) => {
        if (prev.completedWorldQuests.includes(questId)) return prev;
        const baseNext: PersistedGameState = {
          ...prev,
          completedWorldQuests: [...prev.completedWorldQuests, questId],
          coins: prev.coins + reward,
        };
        if (consumeHeldItem) {
          return releaseHeldItemForPlayer(baseNext, baseNext.localPlayerId).nextState;
        }
        return baseNext;
      });
      setSessionCoinsEarned((prev) => prev + reward);
      flashAutoSaved();
      AudioMgr.playSFX('victory');
      worldRef.current?.spawnBurst('player', '#34D399', 26);
      worldRef.current?.spawnBurst('player', '#FACC15', 18);
      showToast(`Quest Selesai: ${quest.titleEn}! (+${reward} LexBux)`, 3800);
      VoiceMgr.speak(
        `Awesome job, ${playerName}! You completed the quest: ${quest.titleEn}! You earned ${reward} LexBux!`,
        'en-US',
        { interrupt: true, voiceProfile: 'robot' },
      );
      return true;
    },
    [activeBuffs.coinBonusPct, flashAutoSaved, showToast],
  );

  const handleReleaseHeldItem = useCallback(() => {
    const curr = gameStateRef.current;
    const lp = getLocalPlayer(curr);
    if (!lp.heldItem) return;
    const itemMeta = CARRY_ITEMS[lp.heldItem];
    const { originZone } = releaseHeldItemForPlayer(curr, curr.localPlayerId);
    AudioMgr.playSFX('click');
    setGameState((prev) => releaseHeldItemForPlayer(prev, prev.localPlayerId).nextState);
    const originLabel =
      originZone && originZone !== 'outside'
        ? INTERIOR_ROOMS[originZone].titleEn
        : 'tempat asalnya';
    showToast(`${itemMeta.nameEn} (${itemMeta.nameId}) dikembalikan ke ${originLabel}!`, 2800);
  }, [showToast]);

  const handleChangeDisplayName = useCallback(
    (nextName: string, silent = false) => {
      const clean = nextName.trim().slice(0, 20);
      if (!clean) return;
      setGameState((prev) => withUpdatedPlayer(prev, prev.localPlayerId, { displayName: clean }));
      if (!silent) {
        flashAutoSaved();
        showToast(`Nama avatar diperbarui menjadi "${clean}"!`, 2400);
      }
    },
    [flashAutoSaved, showToast],
  );

  const handleUpdateMultiplayer = useCallback((patch: Partial<MultiplayerConfig>) => {
    AudioMgr.playSFX('click');
    setGameState((prev) => ({
      ...prev,
      multiplayer: sanitizeMultiplayerConfig({
        ...prev.multiplayer,
        ...patch,
      }),
    }));
  }, []);

  const handleUpdateAvatarAppearance = useCallback((patch: Partial<EquippedLoadout>) => {
    AudioMgr.playSFX('click');
    setGameState((prev) => {
      const prevPlayer = getLocalPlayer(prev);
      const nextAppearance: EquippedLoadout = {
        ...prevPlayer.avatarAppearance,
        ...patch,
      };
      const nextState = withUpdatedPlayer(prev, prev.localPlayerId, {
        avatarAppearance: nextAppearance,
      });
      savePlayerIdentity({
        playerId: nextState.localPlayerId,
        displayName: prevPlayer.displayName,
        multiplayer: nextState.multiplayer,
        hasCreatedCharacter: Boolean(nextState.hasCreatedCharacter),
        starterAppearance: sanitizeStarterFields(nextAppearance),
      });
      if (nextState.hasCreatedCharacter || nextState.completedMainMissions > 0) {
        saveState(nextState);
      }
      return nextState;
    });
  }, []);

  const handleConfirmStarterCharacter = useCallback(() => {
    AudioMgr.playSFX('correct');
    setGameState((prev) => {
      const nextState: PersistedGameState = {
        ...prev,
        hasCreatedCharacter: true,
      };
      saveState(nextState);
      return nextState;
    });
    setHasSavedData(true);
    showToast('Starter style saved! Open Wardrobe anytime to change your avatar.', 3000);
  }, [showToast]);

  const handleCompleteNpcExchange = useCallback((): number => {
    const curr = gameStateRef.current;
    const chatSession = activeNpcChatRef.current;
    const isHomeFamilyChat =
      chatSession?.npcId === 'home_dad' || chatSession?.npcId === 'home_mom';

    if (isHomeFamilyChat) {
      const home = getLocalPlayerHome(curr);
      const currentVisit = Math.max(1, home.homeVisitCount);
      if (home.lastHomeBonusVisit >= currentVisit) {
        return 0;
      }
      const bonus = 5;
      setGameState((prev) => {
        const prevHome = getLocalPlayerHome(prev);
        const visitNum = Math.max(1, prevHome.homeVisitCount);
        if (prevHome.lastHomeBonusVisit >= visitNum) return prev;
        return {
          ...prev,
          coins: prev.coins + bonus,
          playerHomes: {
            ...prev.playerHomes,
            [prev.localPlayerId]: {
              ...prevHome,
              lastHomeBonusVisit: visitNum,
            },
          },
        };
      });
      setSessionCoinsEarned((prev) => prev + bonus);
      flashAutoSaved();
      AudioMgr.playSFX('coin');
      worldRef.current?.spawnBurst('player', '#F472B6', 18);
      showToast('Family Chat Bonus at Home: +5 LexBux!', 2800);
      return bonus;
    }

    const today = getTodayStr();
    if (curr.lastNpcChatBonusDate === today) {
      return 0;
    }
    const bonus = 5;
    setGameState((prev) => {
      if (prev.lastNpcChatBonusDate === today) return prev;
      return {
        ...prev,
        coins: prev.coins + bonus,
        lastNpcChatBonusDate: today,
      };
    });
    setSessionCoinsEarned((prev) => prev + bonus);
    flashAutoSaved();
    AudioMgr.playSFX('coin');
    worldRef.current?.spawnBurst('player', '#FACC15', 18);
    showToast('First Chat Bonus Today: +5 LexBux!', 2800);
    return bonus;
  }, [flashAutoSaved, showToast]);

  const handleExitVehicle = useCallback(() => {
    const curr = gameStateRef.current;
    const lp = getLocalPlayer(curr);
    if (!lp.ridingVehicle) return;
    const vId = lp.ridingVehicle;
    const vMeta = VEHICLES[vId];
    const livePos = worldRef.current?.getPlayerPosition() ?? { x: lp.x, y: lp.y };

    AudioMgr.playSFX('click');

    if (vId === 'boat') {
      const boatX = Math.max(RIVER.x + 18, Math.min(RIVER.x + RIVER.w - 18, livePos.x));
      const boatY = Math.max(280, Math.min(WORLD_H - 280, livePos.y));
      const landingEast = livePos.x >= RIVER.x + RIVER.w / 2;
      const landX = landingEast ? RIVER.x + RIVER.w + 38 : RIVER.x - 38;
      const landY = Math.max(280, Math.min(WORLD_H - 280, boatY));

      worldRef.current?.teleportPlayer(landX, landY, landingEast ? 'right' : 'left');
      setGameState((prev) =>
        withUpdatedPlayer(
          {
            ...prev,
            vehiclePositions: {
              ...prev.vehiclePositions,
              boat: { x: boatX, y: boatY },
            },
          },
          prev.localPlayerId,
          {
            ridingVehicle: null,
            x: landX,
            y: landY,
          },
        ),
      );
      showToast(
        landingEast ? 'Landed on East Island!' : 'Dismounted Wooden Boat on the West shore!',
        2600,
      );
      if (landingEast && !curr.completedWorldQuests.includes('boat_to_east_island')) {
        completeWorldQuest('boat_to_east_island');
      }
      return;
    }

    setGameState((prev) =>
      withUpdatedPlayer(
        {
          ...prev,
          vehiclePositions: {
            ...prev.vehiclePositions,
            [vId]: { x: livePos.x, y: livePos.y },
          },
        },
        prev.localPlayerId,
        {
          ridingVehicle: null,
        },
      ),
    );
    showToast(`Dismounted ${vMeta.nameEn}!`, 2200);
  }, [completeWorldQuest, showToast]);

  const handleTriggerVehicleMilestone = useCallback(
    (milestone: 'bike_to_school' | 'boat_to_east_island') => {
      completeWorldQuest(milestone);
    },
    [completeWorldQuest],
  );

  const launchAdventure = useCallback(
    (targetState: PersistedGameState, isResuming: boolean) => {
      const validatedState = reconcileRankProgress(targetState);
      setGameState(validatedState);
      setSessionCoinsEarned(0);
      setPauseOpen(false);
      setShopOpen(false);
      setWardrobeOpen(false);
      setEvoOpen(false);
      setWorldMapOpen(false);
      setWorldQuestsOpen(false);
      setLearningCard(null);
      setActiveNpcChat(null);
      setExitSummaryOpen(false);
      setNewGameConfirmOpen(false);
      setBackConfirmOpen(false);
      setCelebration(null);
      setDialogOpen(false);

      screenRef.current = 'PLAYING';
      pausedRef.current = false;
      setScreen('PLAYING');

      // Ensure state is immediately persisted and arm mobile Back button trap
      saveState(validatedState);
      setHasSavedData(true);
      try {
        const curr = window.history.state as { siUtuhPintarGuard?: boolean } | null;
        if (!curr?.siUtuhPintarGuard) {
          window.history.pushState(HISTORY_GUARD_STATE, '', window.location.href);
        }
      } catch {
        // Ignore history push restrictions
      }

      AudioMgr.init(
        validatedState.bgmVol,
        validatedState.sfxVol,
        () => screenRef.current === 'PLAYING' && !pausedRef.current,
      );
      AudioMgr.playSFX('victory');

      const playerName = getLocalPlayer(validatedState).displayName;
      if (isResuming) {
        VoiceMgr.speak(
          `Welcome back to Spawn Island, ${playerName}! Your adventure continues right where you left off!`,
          'en-US',
          { interrupt: true, voiceProfile: 'robot' },
        );
        if (validatedState.missionInProgress || validatedState.activeLessonIdx > 0) {
          const resumingMission = getNextActiveMission(validatedState.completedMissionIds ?? []);
          const totalSteps = Math.max(1, resumingMission?.lessons.length ?? 1);
          const currentStep = Math.min(validatedState.activeLessonIdx + 1, totalSteps);
          showToast(
            `Session resumed! Continue Mission #${resumingMission?.id ?? 1} from Step ${currentStep}/${totalSteps}.`,
            3400,
          );
        } else {
          showToast(`Welcome back, ${playerName}! Your adventure progress is auto-saved.`, 3000);
        }
      } else {
        VoiceMgr.speak(
          `Welcome to Spawn Island, ${playerName}! Follow the yellow arrow to meet Officer Bob!`,
          'en-US',
          { interrupt: true, voiceProfile: 'robot' },
        );
        showToast('Follow the golden arrow to Officer Bob to start your English Main Missions!', 3200);
      }
    },
    [showToast],
  );

  const handleContinueAdventure = (committedName?: string) => {
    void enterAppFullscreen();
    const current = gameStateRef.current;
    const cleanName = committedName?.trim().slice(0, 20);
    const namedState = cleanName
      ? withUpdatedPlayer(current, current.localPlayerId, { displayName: cleanName })
      : current;
    const readyState: PersistedGameState = {
      ...namedState,
      hasCreatedCharacter: true,
    };
    const lp = getLocalPlayer(readyState);
    savePlayerIdentity({
      playerId: readyState.localPlayerId,
      displayName: lp.displayName,
      multiplayer: readyState.multiplayer,
      hasCreatedCharacter: true,
      starterAppearance: sanitizeStarterFields(lp.avatarAppearance),
    });
    launchAdventure(readyState, hasSavedData);
  };

  const handleConfirmNewGame = () => {
    AudioMgr.playSFX('click');
    const prev = gameStateRef.current;
    const prevPlayer = getLocalPlayer(prev);
    savePlayerIdentity({
      playerId: prev.localPlayerId,
      displayName: prevPlayer.displayName,
      multiplayer: prev.multiplayer,
      hasCreatedCharacter: false,
    });
    const fresh = resetSavedState();
    const freshWithNewFlag: PersistedGameState = {
      ...fresh,
      hasCreatedCharacter: false,
    };
    setHasSavedData(false);
    setNewGameConfirmOpen(false);
    setWardrobeOpen(false);
    setShopOpen(false);
    setWorldMapOpen(false);
    setEvoOpen(false);
    setGameState(freshWithNewFlag);
    screenRef.current = 'SPLASH';
    setScreen('SPLASH');
    showToast('Progress reset! Pick your Starter Character Style and press Play Now.', 3400);
  };

  const handleInteract = useCallback(
    (target: InteractTarget) => {
      AudioMgr.playSFX('click');
      const curr = gameStateRef.current;
      const lp = getLocalPlayer(curr);
      const playerName = lp.displayName;

      if (target.type === 'enter_building') {
        const building = getBuildingById(target.zone);
        const isHouse = target.zone === 'house';
        const isOwnHouse =
          !isHouse || !target.houseOwnerId || target.houseOwnerId === curr.localPlayerId;
        const houseOwnerId = isHouse && target.houseOwnerId ? target.houseOwnerId : curr.localPlayerId;
        const houseOwnerName =
          isHouse && target.houseOwnerName ? target.houseOwnerName : playerName;
        const housePlotIdx =
          typeof target.housePlotIndex === 'number'
            ? target.housePlotIndex
            : localAssignedPlotIndexRef.current;
        const houseRankIdx =
          typeof target.houseRankIndex === 'number' ? target.houseRankIndex : curr.rankIndex;
        const houseRankLabel = RANKS[Math.max(0, Math.min(RANKS.length - 1, houseRankIdx))] ?? 'NOOB';

        const ownerHouseProfile = isHouse
          ? isOwnHouse
            ? getLocalPlayerHouseProfile(curr)
            : sanitizeHouseProfile(
                target.houseProfile ?? remotePlayersRef.current.get(houseOwnerId)?.houseProfile,
                houseOwnerId,
                houseRankIdx,
              )
          : getLocalPlayerHouseProfile(curr);

        const room = isHouse
          ? getHouseInteriorDef(houseOwnerName, ownerHouseProfile)
          : INTERIOR_ROOMS[target.zone];

        const exitOutsideX =
          typeof target.spawnOutsideX === 'number' ? target.spawnOutsideX : building.spawnOutsideX;
        const exitOutsideY =
          typeof target.spawnOutsideY === 'number' ? target.spawnOutsideY : building.spawnOutsideY;

        if (isHouse) {
          const nextHouseView: ActiveHouseView = {
            ownerId: houseOwnerId,
            displayName: houseOwnerName,
            plotIndex: housePlotIdx,
            rankIndex: houseRankIdx,
            houseProfile: ownerHouseProfile,
            isOwnHouse,
          };
          activeHouseViewRef.current = nextHouseView;
          setActiveHouseView(nextHouseView);
        }

        setGameState((prev) => {
          const prevPlayer = getLocalPlayer(prev);
          const nextVehicles = { ...prev.vehiclePositions };
          if (prevPlayer.ridingVehicle && prevPlayer.ridingVehicle !== 'boat') {
            nextVehicles[prevPlayer.ridingVehicle] = {
              x: exitOutsideX + 42,
              y: exitOutsideY + 10,
            };
          }
          const updated = withUpdatedPlayer(
            {
              ...prev,
              outsideX: exitOutsideX,
              outsideY: exitOutsideY,
              vehiclePositions: nextVehicles,
            },
            prev.localPlayerId,
            {
              currentZone: target.zone,
              x: room.spawnX,
              y: room.spawnY,
              ridingVehicle: null,
            },
          );
          return isHouse && isOwnHouse ? recordPlayerHomeVisit(updated, prev.localPlayerId) : updated;
        });

        if (isHouse) {
          if (!isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
            const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
            if (
              activeMain &&
              activeMain.actionKind === 'social_action' &&
              activeMain.socialConfig?.socialType === 'visit_house'
            ) {
              triggerActionMissionRef.current?.(activeMain);
              return;
            }
          }
          const lvl = ownerHouseProfile.houseLevel;
          if (isOwnHouse) {
            showToast(
              `Welcome to ${playerName}'s House (Plot #${housePlotIdx + 1} · Rank ${houseRankLabel} · Lv.${lvl})!`,
              3400,
            );
            VoiceMgr.speak(
              `Welcome home, ${playerName}! Tap any furniture inside your Level ${lvl} house to practice English vocabulary!`,
              'en-US',
              { interrupt: true, voiceProfile: 'robot' },
            );
          } else {
            showToast(
              `Visiting ${houseOwnerName}'s House (Plot #${housePlotIdx + 1} · Rank ${houseRankLabel} · Lv.${lvl})!`,
              3400,
            );
            VoiceMgr.speak(
              `Welcome to ${houseOwnerName}'s Level ${lvl} House! Feel free to explore and practice English together!`,
              'en-US',
              { interrupt: true, voiceProfile: 'robot' },
            );
          }
        } else {
          showToast(`Entered ${building.nameEn}!`);
          VoiceMgr.speak(`Welcome inside ${building.nameEn}!`, 'en-US', {
            interrupt: true,
            voiceProfile: 'robot',
          });
        }
        return;
      }

      if (target.type === 'world_activity_spot') {
        if (isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
          const reset = getTimeUntilDailyReset();
          showToast(
            `Kuota ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Misi Utama hari ini selesai! Misi berikutnya terbuka besok (reset dalam ${reset.labelId}).`,
            4600,
          );
          return;
        }
        const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
        if (activeMain && activeMain.id === target.missionId) {
          worldRef.current?.spawnBurst('player', '#FACC15', 24);
          triggerActionMissionRef.current?.(activeMain);
        }
        return;
      }

      if (target.type === 'exit_building') {
        const activeRegion = getRegionById(curr.currentRegion);
        setGameState((prev) =>
          withUpdatedPlayer(prev, prev.localPlayerId, {
            currentZone: 'outside',
            x: prev.outsideX,
            y: prev.outsideY,
          }),
        );
        showToast(`Exited to ${activeRegion.name}!`);
        return;
      }

      if (target.type === 'furniture') {
        if (lp.currentZone === 'outside') return;
        const hv = activeHouseViewRef.current;
        const room =
          lp.currentZone === 'house'
            ? getHouseInteriorDef(hv.displayName, hv.houseProfile)
            : INTERIOR_ROOMS[lp.currentZone];
        const furn = room.furniture.find((f) => f.id === target.furnitureId);
        if (!furn) return;
        const sentEn = formatPlayerText(furn.sentenceEn, playerName);
        const sentId = formatPlayerText(furn.sentenceId, playerName);
        const vocabKey = `${lp.currentZone}:${furn.id}`;
        const firstInspectToday = !curr.inspectedVocabIdsToday.includes(vocabKey);
        if (firstInspectToday) {
          // Vocabulary inspection grants +5 LexBux ONLY — never affects Rank or Stars
          const vocabBonus = 5;
          setGameState((prev) => {
            if (prev.inspectedVocabIdsToday.includes(vocabKey)) return prev;
            return {
              ...prev,
              coins: prev.coins + vocabBonus,
              inspectedVocabIdsToday: [...prev.inspectedVocabIdsToday, vocabKey],
            };
          });
          setSessionCoinsEarned((prev) => prev + vocabBonus);
          AudioMgr.playSFX('coin');
          showToast(`New Vocabulary: ${furn.nameEn} (+${vocabBonus} LexBux)`, 2600);
        }
        const activeHomeOwner = hv.displayName || playerName;
        const badgeLabel =
          lp.currentZone === 'house' && furn.roomLabel
            ? `${activeHomeOwner}'s House · ${furn.roomLabel}`
            : formatPlayerText(room.titleEn, playerName);
        setLearningCard({
          category: 'Furniture',
          titleEn: furn.nameEn,
          titleId: furn.nameId,
          sentenceEn: sentEn,
          sentenceId: sentId,
          badge: firstInspectToday ? `${badgeLabel} · +5 LexBux` : badgeLabel,
          voiceProfile: 'robot',
        });
        if (!isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
          const activeMainForFurn = getNextActiveMission(curr.completedMissionIds ?? []);
          if (
            activeMainForFurn &&
            activeMainForFurn.actionKind === 'world_activity' &&
            activeMainForFurn.activityConfig?.activityType === 'inspect_furniture' &&
            (!activeMainForFurn.activityConfig.buildingZone ||
              activeMainForFurn.activityConfig.buildingZone === lp.currentZone)
          ) {
            setLearningCard(null);
            triggerActionMissionRef.current?.(activeMainForFurn);
            return;
          }
        }
        VoiceMgr.speak(`${furn.nameEn}. ${sentEn}`, 'en-US', {
          interrupt: true,
          voiceProfile: 'robot',
        });
        return;
      }

      if (target.type === 'pickup_item') {
        const worldItem = target.worldItemId
          ? curr.worldItems.find((w) => w.id === target.worldItemId)
          : curr.worldItems.find(
              (w) =>
                w.originZone === lp.currentZone &&
                w.itemId === target.itemId &&
                w.heldByPlayerId === null,
            );
        if (!worldItem) {
          showToast('Benda ini sedang dipegang pemain lain!');
          return;
        }
        const itemMeta = CARRY_ITEMS[worldItem.itemId];
        const prevItem = lp.heldItem;
        setGameState(
          (prev) => pickupWorldItemForPlayer(prev, prev.localPlayerId, worldItem.id).nextState,
        );
        AudioMgr.playSFX('coin');
        worldRef.current?.spawnBurst('player', itemMeta.color, 16);
        if (prevItem && prevItem !== worldItem.itemId) {
          const oldMeta = CARRY_ITEMS[prevItem];
          showToast(
            `Benda diganti: ${oldMeta.nameEn} dikembalikan, kini memegang ${itemMeta.nameEn} (${itemMeta.nameId})!`,
            3200,
          );
        } else {
          showToast(`Memegang: ${itemMeta.nameEn} (${itemMeta.nameId})!`, 2800);
        }
        VoiceMgr.speak(`You took the ${itemMeta.nameEn}! ${itemMeta.sentenceEn}`, 'en-US', {
          interrupt: true,
          voiceProfile: 'robot',
        });
        return;
      }

      if (target.type === 'ride_vehicle') {
        const vMeta = VEHICLES[target.vehicleId];
        const vPos = curr.vehiclePositions[target.vehicleId];
        worldRef.current?.teleportPlayer(vPos.x, vPos.y, 'right');
        setGameState((prev) =>
          withUpdatedPlayer(prev, prev.localPlayerId, {
            ridingVehicle: target.vehicleId,
            x: vPos.x,
            y: vPos.y,
          }),
        );
        showToast(`Naik ${vMeta.nameEn} (+${vMeta.speedBonusPct}% Kecepatan)!`, 2800);
        if (!isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
          const activeMainForVehicle = getNextActiveMission(curr.completedMissionIds ?? []);
          if (
            activeMainForVehicle &&
            activeMainForVehicle.actionKind === 'world_activity' &&
            activeMainForVehicle.activityConfig?.activityType === 'ride_vehicle' &&
            (!activeMainForVehicle.activityConfig.vehicleId ||
              activeMainForVehicle.activityConfig.vehicleId === target.vehicleId)
          ) {
            triggerActionMissionRef.current?.(activeMainForVehicle);
            return;
          }
        }
        VoiceMgr.speak(vMeta.sentenceEn, 'en-US', { interrupt: true, voiceProfile: 'robot' });
        return;
      }

      if (target.type === 'animal') {
        const meta = ANIMALS_META[target.animalId];
        if (
          target.animalId === 'horse' &&
          lp.heldItem === 'apple' &&
          !curr.completedWorldQuests.includes('feed_horse_apple')
        ) {
          completeWorldQuest('feed_horse_apple', true);
          return;
        }
        if (!isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
          const activeMainForAnimal = getNextActiveMission(curr.completedMissionIds ?? []);
          if (
            activeMainForAnimal &&
            activeMainForAnimal.actionKind === 'world_activity' &&
            activeMainForAnimal.activityConfig?.activityType === 'interact_animal' &&
            (!activeMainForAnimal.activityConfig.animalId ||
              activeMainForAnimal.activityConfig.animalId === target.animalId)
          ) {
            triggerActionMissionRef.current?.(activeMainForAnimal);
            return;
          }
        }
        setLearningCard({
          category: 'Animal',
          titleEn: meta.nameEn,
          titleId: meta.nameId,
          sentenceEn: meta.sentenceEn,
          sentenceId: meta.sentenceId,
          badge: meta.soundEn,
          voiceProfile: 'robot',
        });
        VoiceMgr.speak(`${meta.nameEn}! ${meta.sentenceEn}`, 'en-US', {
          interrupt: true,
          voiceProfile: 'robot',
        });
        return;
      }

      if (target.type === 'interior_npc') {
        if (target.npcId === 'teacher') {
          if (
            lp.heldItem === 'apple' &&
            !curr.completedWorldQuests.includes('apple_to_teacher')
          ) {
            completeWorldQuest('apple_to_teacher', true);
            return;
          }
          const appleQuestDone = curr.completedWorldQuests.includes('apple_to_teacher');
          const msgEn = appleQuestDone
            ? `Thank you for the fresh apple, ${playerName}! Keep practicing English every day!`
            : `Hello ${playerName}! Welcome to Smart School! Could you bring me a red Apple from Town Market?`;
          const msgId = appleQuestDone
            ? `Terima kasih atas apel segarnya, ${playerName}! Terus berlatih Bahasa Inggris setiap hari!`
            : `Halo ${playerName}! Selamat datang di Smart School! Bisakah kamu membawakan Apple merah dari Town Market?`;
          setLearningCard({
            category: 'NPC',
            titleEn: 'Ms. Clara',
            titleId: 'Guru Bahasa Inggris',
            sentenceEn: msgEn,
            sentenceId: msgId,
            badge: 'Smart School',
            voiceProfile: 'female',
          });
          VoiceMgr.speak(msgEn, 'en-US', { interrupt: true, voiceProfile: 'female' });
          return;
        }

        if (target.npcId === 'shopkeeper') {
          if (
            lp.heldItem === 'blue_book' &&
            !curr.completedWorldQuests.includes('book_to_market')
          ) {
            completeWorldQuest('book_to_market', true);
            return;
          }
          const prevCount = curr.npcTalkCounts['shopkeeper_luna'] ?? 0;
          const { profile, conversation, regionTag } = getRoamingNpcSession(
            'shopkeeper_luna',
            prevCount,
            curr.currentRegion,
            curr.rankIndex,
            playerName,
          );
          const nextCount = prevCount + 1;
          setGameState((prev) => ({
            ...prev,
            npcTalkCounts: {
              ...prev.npcTalkCounts,
              shopkeeper_luna: nextCount,
            },
          }));
          setActiveNpcChat({
            npcId: 'shopkeeper_luna',
            profile,
            conversation,
            meetingNumber: nextCount,
            regionTag: `Town Market · ${regionTag}`,
          });
          return;
        }
      }

      if (target.type === 'family_npc') {
        const home = getLocalPlayerHome(curr);
        const visitNum = Math.max(1, home.homeVisitCount);
        const prevTalkCount =
          target.memberId === 'dad' ? home.dadTalkCount : home.momTalkCount;
        const { profile, conversation, regionTag } = getHomeFamilySession(
          target.memberId,
          visitNum,
          prevTalkCount,
          curr.currentRegion,
          playerName,
        );
        const nextTalkCount = prevTalkCount + 1;
        setGameState((prev) => recordFamilyTalk(prev, prev.localPlayerId, target.memberId));
        setActiveNpcChat({
          npcId: profile.id,
          profile,
          conversation,
          meetingNumber: nextTalkCount,
          regionTag,
        });
        return;
      }

      if (target.type === 'roaming_npc') {
        const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
        if (
          activeMain &&
          activeMain.npcId === target.npcId &&
          (activeMain.actionKind === 'vocab_quiz' ||
            activeMain.actionKind === 'word_blocks' ||
            activeMain.actionKind === 'dialogue_roleplay')
        ) {
          if (isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
            const reset = getTimeUntilDailyReset();
            showToast(
              `Kuota harian ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Misi Utama selesai! Misi #${activeMain.id} terbuka lagi besok (${reset.labelId}).`,
              4600,
            );
          } else {
            setGameState((prev) => ({
              ...prev,
              activeLessonIdx: prev.missionInProgress
                ? Math.min(prev.activeLessonIdx, Math.max(0, activeMain.lessons.length - 1))
                : 0,
              missionInProgress: true,
            }));
            setDialogOpen(true);
            return;
          }
        } else if (
          activeMain &&
          activeMain.npcId === target.npcId &&
          activeMain.actionKind === 'world_activity' &&
          activeMain.activityConfig?.activityType === 'sit_bench'
        ) {
          triggerActionMissionRef.current?.(activeMain);
          return;
        }

        const prevCount = curr.npcTalkCounts[target.npcId] ?? 0;
        const { profile, conversation, regionTag } = getRoamingNpcSession(
          target.npcId,
          prevCount,
          curr.currentRegion,
          curr.rankIndex,
          playerName,
        );
        const nextCount = prevCount + 1;
        setGameState((prev) => ({
          ...prev,
          npcTalkCounts: {
            ...prev.npcTalkCounts,
            [target.npcId]: nextCount,
          },
        }));
        setActiveNpcChat({
          npcId: target.npcId,
          profile,
          conversation,
          meetingNumber: nextCount,
          regionTag,
        });
        return;
      }

      if (target.type === 'mission_npc') {
        if (
          lp.heldItem === 'wrench' &&
          !curr.completedWorldQuests.includes('wrench_to_bob')
        ) {
          completeWorldQuest('wrench_to_bob', true);
          return;
        }
        const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
        if (activeMain && isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
          const reset = getTimeUntilDailyReset();
          showToast(
            `Officer Bob: Kuota ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Misi Utama hari ini sudah tuntas! Misi #${activeMain.id} terbuka besok (${reset.labelId}).`,
            4800,
          );
          VoiceMgr.speak(
            `Awesome discipline today, ${playerName}! You finished all ten daily main missions. Rest up and return tomorrow for mission number ${activeMain.id}!`,
            'en-US',
            { interrupt: true, voiceProfile: 'adult_male' },
          );
          return;
        }
        if (
          activeMain &&
          activeMain.npcId === 'officer_bob' &&
          (activeMain.actionKind === 'vocab_quiz' ||
            activeMain.actionKind === 'word_blocks' ||
            activeMain.actionKind === 'dialogue_roleplay')
        ) {
          setGameState((prev) => ({
            ...prev,
            activeLessonIdx: prev.missionInProgress
              ? Math.min(prev.activeLessonIdx, Math.max(0, activeMain.lessons.length - 1))
              : 0,
            missionInProgress: true,
          }));
          setDialogOpen(true);
        } else if (activeMain) {
          const hintMsg = `Officer Bob: Misi aktif #${activeMain.id} [${activeMain.category}] ada di ${activeMain.npcName}! ${activeMain.instruction}`;
          showToast(hintMsg, 4600);
          VoiceMgr.speak(
            `Great to see you, ${playerName}! Your active mission number ${activeMain.id} is waiting with ${activeMain.npcName}!`,
            'en-US',
            { interrupt: true, voiceProfile: 'adult_male' },
          );
        } else {
          showToast('Officer Bob: Selamat! Semua 100 misi unik sudah kamu selesaikan!', 4000);
          VoiceMgr.speak(
            `Congratulations, ${playerName}! You have already mastered all one hundred unique missions!`,
            'en-US',
            { interrupt: true, voiceProfile: 'adult_male' },
          );
        }
      } else if (target.type === 'shop') {
        setShopOpen(true);
      } else if (target.type === 'chest') {
        if (!curr.chestOpened) {
          const chestCoins = applyCoinMultiplier(20, activeBuffs.coinBonusPct);
          setGameState((prev) => ({
            ...prev,
            chestOpened: true,
            coins: prev.coins + chestCoins,
          }));
          setSessionCoinsEarned((prev) => prev + chestCoins);
          flashAutoSaved();
          AudioMgr.playSFX('coin');
          worldRef.current?.spawnBurst('chest', '#FACC15', 22);
          showToast(`Found ${chestCoins} LexBux in the Explorer Chest!`);
          VoiceMgr.speak(
            `Awesome! You found ${chestCoins} LexBux in the treasure chest!`,
            'en-US',
            { voiceProfile: 'robot' },
          );
        } else {
          showToast('Explorer Chest is already opened.');
        }
      } else if (target.type === 'bridge') {
        if (!curr.bridgeRepaired) {
          showToast('The Signal Bridge is broken! Talk to Officer Bob nearby or take the Wooden Boat!');
          VoiceMgr.speak(
            'The signal bridge is broken. Talk to Officer Bob to repair it, or take the wooden boat at the pier!',
            'en-US',
            { interrupt: true, voiceProfile: 'adult_male' },
          );
        } else {
          showToast('The Signal Bridge is shining green! You can cross safely!');
        }
      }
    },
    [activeBuffs.coinBonusPct, completeWorldQuest, flashAutoSaved, showToast],
  );

  const completeMainMission = useCallback(
    (missionOverride?: MainMissionDef) => {
      setDialogOpen(false);

      const curr = gameStateRef.current;
      // Daily Main Mission Quota guard (max 10 Main Missions per calendar day for balanced multi-day pacing)
      if (isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
        const reset = getTimeUntilDailyReset();
        showToast(
          `Kuota ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Misi Utama hari ini sudah penuh! Kembali besok (reset dalam ${reset.labelId}).`,
          4600,
        );
        return;
      }

      const existingIds = curr.completedMissionIds ?? [];
      const mission = missionOverride ?? getNextActiveMission(existingIds);
      // Anti-duplicate guard: never credit the same unique mission twice!
      if (!mission || existingIds.includes(mission.id)) {
        return;
      }

      const nextCompletedIds = [...existingIds, mission.id].sort((a, b) => a - b);
      const prevProgress = computeRankFromMainMissions(curr.completedMainMissions);
      const nextCompletedMain = nextCompletedIds.length;
      const nextProgress = computeRankFromMainMissions(nextCompletedMain);

      const rankedUp = nextProgress.rankIndex > prevProgress.rankIndex;
      const starredUp = rankedUp || nextProgress.star > prevProgress.star;
      const justFinishedGame = nextCompletedMain === MAX_MAIN_MISSIONS;

      const justFixedBridge = !curr.bridgeRepaired && mission.id === 1;
      const nextDailyCount = curr.dailyCount + 1;
      const dailyJustFinished = nextDailyCount >= 10 && !curr.dailyBonusClaimed;
      const today = getTodayStr();
      const nextStreak =
        dailyJustFinished && curr.lastCompletedDate !== today ? curr.streak + 1 : curr.streak;

      const isPerfect = curr.missionMistakes === 0;
      const perfectBonusBase = isPerfect ? activeBuffs.perfectMissionBonus : 0;

      const baseMissionReward = mission.rewardCoins || 30;
      const missionCoins = applyCoinMultiplier(baseMissionReward, activeBuffs.coinBonusPct);
      const perfectCoins =
        perfectBonusBase > 0 ? applyCoinMultiplier(perfectBonusBase, activeBuffs.coinBonusPct) : 0;
      const dailyCoins = dailyJustFinished ? applyCoinMultiplier(100, activeBuffs.coinBonusPct) : 0;
      const totalBonusCoins = missionCoins + perfectCoins + dailyCoins;

      const newlyUnlockedIds = nextProgress.unlockedRegions.filter(
        (id) => !prevProgress.unlockedRegions.includes(id),
      );
      const newestUnlockedRegion =
        newlyUnlockedIds.length > 0
          ? getRegionById(newlyUnlockedIds[newlyUnlockedIds.length - 1])
          : null;

      setGameState((prev) =>
        reconcileRankProgress({
          ...prev,
          completedMissionIds: nextCompletedIds,
          completedMainMissions: nextCompletedMain,
          totalMissions: nextCompletedMain,
          rankIndex: nextProgress.rankIndex,
          star: nextProgress.star,
          missionsInStar: nextProgress.missionsInStar,
          activeLessonIdx: 0,
          missionInProgress: false,
          missionMistakes: 0,
          missionShieldUsed: false,
          missionHintsUsed: 0,
          bridgeRepaired: prev.bridgeRepaired || mission.id === 1,
          coins: prev.coins + totalBonusCoins,
          dailyCount: nextDailyCount,
          dailyBonusClaimed: dailyJustFinished ? true : prev.dailyBonusClaimed,
          streak: nextStreak,
          lastCompletedDate: dailyJustFinished ? today : prev.lastCompletedDate,
          unlockedRegions: nextProgress.unlockedRegions,
          currentRegion: newestUnlockedRegion ? newestUnlockedRegion.id : prev.currentRegion,
        }),
      );
      setSessionCoinsEarned((prev) => prev + totalBonusCoins);
      flashAutoSaved();

      const nextRankName = RANKS[Math.min(nextProgress.rankIndex, RANKS.length - 1)];
      const nextUntilMeta = UNTIL_META[Math.min(nextProgress.rankIndex, UNTIL_META.length - 1)];

      if (rankedUp) {
        showToast(
          newestUnlockedRegion
            ? `Until berevolusi! Kini ${nextUntilMeta.title} (${nextRankName}) · Wilayah Baru: ${newestUnlockedRegion.name}!`
            : `Until berevolusi! Kini ${nextUntilMeta.title} (${nextRankName})!`,
          5200,
        );
      } else if (newestUnlockedRegion) {
        showToast(
          `Rank Up to ${nextRankName}! New Zone Unlocked: ${newestUnlockedRegion.name}!`,
          4400,
        );
      } else if (starredUp) {
        showToast(
          `Star Up! Now ${nextRankName} ★${nextProgress.star} (${nextCompletedMain}/${MAX_MAIN_MISSIONS} Missions)`,
          3800,
        );
      }

      if (rankedUp || newestUnlockedRegion || justFinishedGame) {
        AudioMgr.playSFX('evolve');
        worldRef.current?.spawnBurst('until', '#FACC15', 38);
      } else if (justFixedBridge) {
        AudioMgr.playSFX('bridge');
        worldRef.current?.spawnBurst('bridge', '#34D399', 36);
      } else {
        AudioMgr.playSFX('victory');
      }

      const rewardParts = [`+${missionCoins} Mission #${mission.id}`];
      if (perfectCoins > 0) rewardParts.push(`+${perfectCoins} Perfect (Until Guardian+)`);
      if (dailyCoins > 0) rewardParts.push(`+${dailyCoins} Daily Bonus`);
      const rewardSummary = `${rewardParts.join(' · ')} LexBux!`;

      const playerName = getLocalPlayer(curr).displayName;
      if (justFinishedGame) {
        setCelebration({
          emoji: '👑',
          title: '100/100 UNIQUE MISSIONS COMPLETE!',
          desc: `Incredible work, ${playerName}! You mastered all 100 unique English Missions as PRO ★5 with ${nextUntilMeta.title}!`,
          reward: rewardSummary,
        });
        VoiceMgr.speak(
          `Congratulations, ${playerName}! You completed all one hundred unique missions and mastered the English adventure!`,
          'en-US',
          { voiceProfile: 'robot' },
        );
      } else if (dailyJustFinished) {
        const reset = getTimeUntilDailyReset();
        setCelebration({
          emoji: '🎉',
          title: rankedUp
            ? `UNTIL EVOLVED: ${nextUntilMeta.title.toUpperCase()}!`
            : `DAILY QUOTA 10/10 COMPLETE!`,
          desc: `Finished "${mission.title}" [${mission.category}]! Today's ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Main Missions are complete · Next Main Mission unlocks in ${reset.labelEn}. You can still explore, do World Quests & chat with NPCs!`,
          reward: rewardSummary,
        });
        VoiceMgr.speak(
          `Awesome job, ${playerName}! You completed all ten daily main missions for today! Come back tomorrow to keep climbing your rank!`,
          'en-US',
          { voiceProfile: 'robot' },
        );
      } else {
        setCelebration({
          emoji: rankedUp
            ? '✨'
            : justFixedBridge
              ? '🌉'
              : mission.category === 'World Activity'
                ? '🌍'
                : mission.category === 'Social'
                  ? '🤝'
                  : '🏆',
          title: rankedUp
            ? `UNTIL EVOLVED: ${nextUntilMeta.title.toUpperCase()}!`
            : justFixedBridge
              ? 'MISSION #1: SIGNAL BRIDGE FIXED!'
              : `MISSION #${mission.id} COMPLETE!`,
          desc: rankedUp
            ? `Congrats on reaching Rank ${nextRankName}, ${playerName}! Until evolved into ${nextUntilMeta.title} — ${nextUntilMeta.desc}.`
            : `[${mission.category}] ${mission.title} — Progress: ${nextCompletedMain}/${MAX_MAIN_MISSIONS} (${nextRankName} ★${nextProgress.star}).`,
          reward: rewardSummary,
        });
        VoiceMgr.speak(
          rankedUp
            ? `Rank up! Until has evolved into ${nextUntilMeta.title}! Amazing work, ${playerName}!`
            : `${mission.rewardPhraseEn} You earned ${totalBonusCoins} LexBux!`,
          'en-US',
          { voiceProfile: 'robot' },
        );
      }
    },
    [activeBuffs.coinBonusPct, activeBuffs.perfectMissionBonus, flashAutoSaved, showToast],
  );
  completeMainMissionRef.current = completeMainMission;

  // Advanced Ranks (EXPLORER, ADVENTURER, PRO) attach a 2–3 step English Field Check after 3D World Activity / Social actions.
  const triggerActionMissionStep = useCallback(
    (mission: MainMissionDef) => {
      const curr = gameStateRef.current;
      if (isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)) {
        const reset = getTimeUntilDailyReset();
        showToast(
          `Kuota ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Misi Utama hari ini sudah selesai! Misi #${mission.id} terbuka besok (${reset.labelId}).`,
          4400,
        );
        return;
      }
      if (mission.lessons && mission.lessons.length > 0) {
        setShopOpen(false);
        setGameState((prev) => ({
          ...prev,
          activeLessonIdx: prev.missionInProgress
            ? Math.min(prev.activeLessonIdx, Math.max(0, mission.lessons.length - 1))
            : 0,
          missionInProgress: true,
        }));
        setDialogOpen(true);
        showToast(
          `Aksi 3D selesai! Jawab ${mission.lessons.length} tahap English Field Check untuk menuntaskan Misi #${mission.id}!`,
          3800,
        );
      } else {
        completeMainMissionRef.current?.(mission);
      }
    },
    [showToast],
  );
  triggerActionMissionRef.current = triggerActionMissionStep;

  const handlePlayerEmote = useCallback((emote: 'wave' | 'cheer') => {
    const curr = gameStateRef.current;
    const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
    if (!activeMain || activeMain.actionKind !== 'social_action' || !activeMain.socialConfig) return;
    if (
      (emote === 'wave' && activeMain.socialConfig.socialType === 'emote_wave') ||
      (emote === 'cheer' && activeMain.socialConfig.socialType === 'emote_cheer')
    ) {
      triggerActionMissionRef.current?.(activeMain);
    }
  }, []);

  const handlePlayerSit = useCallback((_seatLabel: string | null) => {
    const curr = gameStateRef.current;
    const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
    if (
      activeMain &&
      activeMain.actionKind === 'world_activity' &&
      activeMain.activityConfig?.activityType === 'sit_bench'
    ) {
      triggerActionMissionRef.current?.(activeMain);
    }
  }, []);

  const handleTryShopItem = useCallback((_id: ShopItemId) => {
    const curr = gameStateRef.current;
    const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
    if (
      activeMain &&
      activeMain.actionKind === 'social_action' &&
      activeMain.socialConfig?.socialType === 'try_shop_item'
    ) {
      triggerActionMissionRef.current?.(activeMain);
    }
  }, []);

  const handleSelectWorldRegion = (regionId: WorldRegionId) => {
    const curr = gameStateRef.current;
    if (!curr.unlockedRegions.includes(regionId)) return;
    const region = getRegionById(regionId);
    const playerName = getLocalPlayer(curr).displayName;

    setWorldMapOpen(false);
    setGameState((prev) => {
      if (screenRef.current !== 'PLAYING') {
        return { ...prev, currentRegion: regionId };
      }
      return withUpdatedPlayer(
        {
          ...prev,
          currentRegion: regionId,
          outsideX: region.spawnX,
          outsideY: region.spawnY,
        },
        prev.localPlayerId,
        {
          currentZone: 'outside',
          x: region.spawnX,
          y: region.spawnY,
          ridingVehicle: null,
        },
      );
    });

    if (screenRef.current === 'PLAYING') {
      worldRef.current?.teleportPlayer(region.spawnX, region.spawnY, 'down');
      worldRef.current?.spawnBurst('player', region.badgeColor, 24);
      VoiceMgr.speak(`Welcome to ${region.name}, ${playerName}!`, 'en-US', {
        interrupt: true,
        voiceProfile: 'robot',
      });
    }
    showToast(`Active Zone: ${region.name} (${region.rankName})`, 2800);
  };

  const handleGateLocked = useCallback(
    (gate: RankForcefieldGateDef, remainingMissions: number) => {
      showToast(
        `Gate Locked! Complete ${remainingMissions} more mission${remainingMissions === 1 ? '' : 's'} to unlock ${gate.rankName}`,
        3600,
      );
    },
    [showToast],
  );

  const handleRegionEnter = useCallback((regionId: WorldRegionId) => {
    setGameState((prev) =>
      prev.currentRegion === regionId ? prev : { ...prev, currentRegion: regionId },
    );
  }, []);

  const handleBuyShopItem = (id: ShopItemId) => {
    const item = SHOP_CATALOG.find((i) => i.id === id);
    if (!item) return;

    if (gameState.coins >= item.price) {
      setGameState((prev) => {
        const prevPlayer = getLocalPlayer(prev);
        return withUpdatedPlayer(
          {
            ...prev,
            coins: prev.coins - item.price,
            ownedItems: prev.ownedItems.includes(id) ? prev.ownedItems : [...prev.ownedItems, id],
          },
          prev.localPlayerId,
          {
            avatarAppearance: {
              ...prevPlayer.avatarAppearance,
              [item.category]: id,
            },
          },
        );
      });
      flashAutoSaved();
      AudioMgr.playSFX('coin');
      showToast(`${item.name} equipped! (${item.buffLabel})`);
      handleTryShopItem(id);
      VoiceMgr.speak(`Awesome! You bought and equipped the ${item.name}!`, 'en-US', {
        voiceProfile: 'adult_male',
      });
    } else {
      AudioMgr.playSFX('wrong');
      showToast(`Need ${item.price - gameState.coins} more LexBux! Complete missions to earn coins.`);
      VoiceMgr.speak('You need more LexBux! Complete missions to earn more coins!', 'en-US', {
        voiceProfile: 'adult_male',
      });
    }
  };

  const handleToggleEquipItem = (id: ShopItemId) => {
    const item = SHOP_CATALOG.find((i) => i.id === id);
    if (!item) return;

    setGameState((prev) => {
      const prevPlayer = getLocalPlayer(prev);
      const isEquipped = prevPlayer.avatarAppearance[item.category] === id;
      let nextVal: ShopItemId | null = isEquipped ? null : id;
      if (item.category === 'body') {
        nextVal = isEquipped ? 'body_standard' : id;
      } else if (item.category === 'outfit') {
        nextVal = isEquipped ? 'outfit_classic' : id;
      } else if (item.category === 'pants') {
        nextVal = isEquipped ? 'pants_navy' : id;
      } else if (item.category === 'shoes') {
        nextVal = isEquipped ? 'shoes_classic' : id;
      }
      return withUpdatedPlayer(prev, prev.localPlayerId, {
        avatarAppearance: {
          ...prevPlayer.avatarAppearance,
          [item.category]: nextVal,
        },
      });
    });
    handleTryShopItem(id);
  };

  // Direct 3D Touch/Click Interaction on Robot Cat Until (also starts/completes Until's unique missions!)
  const handleTouchUntil = useCallback(() => {
    const curr = gameStateRef.current;
    const lp = getLocalPlayer(curr);
    const activeMain = getNextActiveMission(curr.completedMissionIds ?? []);
    if (
      activeMain &&
      activeMain.npcId === 'until_companion' &&
      !isDailyMainMissionLimitReached(curr.dailyCount, curr.dailyDate)
    ) {
      if (
        activeMain.actionKind === 'social_action' &&
        activeMain.socialConfig?.socialType === 'pet_until'
      ) {
        worldRef.current?.spawnBurst('until', '#38BDF8', 22);
        triggerActionMissionRef.current?.(activeMain);
        return;
      }
      if (
        activeMain.actionKind === 'vocab_quiz' ||
        activeMain.actionKind === 'word_blocks' ||
        activeMain.actionKind === 'dialogue_roleplay'
      ) {
        setGameState((prev) => ({
          ...prev,
          activeLessonIdx: prev.missionInProgress
            ? Math.min(prev.activeLessonIdx, Math.max(0, activeMain.lessons.length - 1))
            : 0,
          missionInProgress: true,
        }));
        setDialogOpen(true);
        return;
      }
    }
    const nextTouchCount = (lp.untilTouchCount ?? 0) + 1;

    setGameState((prev) =>
      withUpdatedPlayer(prev, prev.localPlayerId, {
        untilTouchCount: (getLocalPlayer(prev).untilTouchCount ?? 0) + 1,
      }),
    );

    const { reaction, key } = getUntilTouchReaction({
      touchCount: nextTouchCount,
      displayName: lp.displayName,
      zone: lp.currentZone,
      region: curr.currentRegion,
      heldItem: lp.heldItem,
      ridingVehicle: lp.ridingVehicle,
      lastKey: lastUntilReactionKeyRef.current,
    });
    lastUntilReactionKeyRef.current = key;

    AudioMgr.playSFX('correct');
    VoiceMgr.speak(reaction.en, 'en-US', {
      interrupt: true,
      voiceProfile: 'until_playful',
    });

    setUntilBubble({
      en: reaction.en,
      id: reaction.id,
      tag: reaction.tag,
      emoji: reaction.emoji,
      touchCount: nextTouchCount,
    });
    if (untilBubbleTimerRef.current !== null) {
      window.clearTimeout(untilBubbleTimerRef.current);
    }
    untilBubbleTimerRef.current = window.setTimeout(() => {
      setUntilBubble(null);
      untilBubbleTimerRef.current = null;
    }, 4500);
  }, []);

  const handleOpenSaveExit = () => {
    AudioMgr.playSFX('click');
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    setWorldMapOpen(false);
    setWorldQuestsOpen(false);
    setLearningCard(null);
    setActiveNpcChat(null);
    setBackConfirmOpen(false);
    setCelebration(null);
    const snapshot = flushSaveNow(false);
    setGameState(snapshot);
    setExitSummaryOpen(true);

    const playerName = getLocalPlayer(snapshot).displayName;
    const hasUnfinishedGoal =
      dialogOpen ||
      snapshot.missionInProgress ||
      snapshot.activeLessonIdx > 0 ||
      snapshot.dailyCount < 10;

    if (hasUnfinishedGoal) {
      VoiceMgr.speak(
        "Wait! Are you sure you want to exit? You haven't finished your mission yet!",
        'en-US',
        { interrupt: true, voiceProfile: 'robot' },
      );
    } else {
      VoiceMgr.speak(
        `Awesome job today, ${playerName}! Your progress is safely saved. See you next time!`,
        'en-US',
        { interrupt: true, voiceProfile: 'robot' },
      );
    }
  };

  const handleConfirmExitToTitle = () => {
    AudioMgr.playSFX('click');
    const snapshot = flushSaveNow(false);
    const reconciled = reconcileRankProgress(snapshot);
    setGameState(reconciled);
    setDialogOpen(false);
    setExitSummaryOpen(false);
    setBackConfirmOpen(false);
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    setWorldMapOpen(false);
    setWorldQuestsOpen(false);
    setLearningCard(null);
    setActiveNpcChat(null);
    setCelebration(null);
    AudioMgr.stopFocusBGM();
    VoiceMgr.stop();
    screenRef.current = 'SPLASH';
    setScreen('SPLASH');
  };

  const activeMainMission = useMemo(
    () => getNextActiveMission(gameState.completedMissionIds ?? []),
    [gameState.completedMissionIds],
  );
  const activeMissionSet = useMemo(
    () => (activeMainMission ? toMissionSet(activeMainMission) : null),
    [activeMainMission],
  );

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-slate-950">
      {screen === 'SPLASH' ? (
        <SplashScreen
          state={gameState}
          hasSavedData={hasSavedData}
          onContinue={handleContinueAdventure}
          onRequestNewGame={() => {
            AudioMgr.playSFX('click');
            setNewGameConfirmOpen(true);
          }}
          onOpenEvolutions={() => {
            AudioMgr.playSFX('click');
            setEvoOpen(true);
          }}
          onOpenWorldMap={() => {
            AudioMgr.playSFX('click');
            setWorldMapOpen(true);
          }}
          onOpenShop={() => {
            AudioMgr.playSFX('click');
            setShopOpen(true);
          }}
          onOpenWardrobe={() => {
            AudioMgr.playSFX('click');
            setWardrobeOpen(true);
          }}
          onConfirmStarterCharacter={handleConfirmStarterCharacter}
          onChangeDisplayName={handleChangeDisplayName}
          onUpdateMultiplayer={handleUpdateMultiplayer}
          onUpdateAvatarAppearance={handleUpdateAvatarAppearance}
        />
      ) : (
        <section className="relative h-full w-full overflow-hidden">
          <WorldViewport
            ref={worldRef}
            state={gameState}
            paused={isWorldPaused}
            dialogOpen={dialogOpen}
            minimapRef={minimapRef}
            untilBubble={untilBubble}
            activeHouseView={activeHouseView}
            remotePlayersRef={remotePlayersRef}
            localAssignedPlotIndexRef={localAssignedPlotIndexRef}
            localTransformRef={localTransformRef}
            activeChatBubblesRef={activeChatBubblesRef}
            localPlaySecondsRef={todayPlaySecondsRef}
            playDateRef={playDateRef}
            dbPlaytimeRecordsRef={dbPlaytimeRecordsRef}
            onInteract={handleInteract}
            onTouchUntil={handleTouchUntil}
            onPositionChange={handlePositionChange}
            onExitVehicle={handleExitVehicle}
            onVehicleMove={handleVehicleMove}
            onTriggerVehicleMilestone={handleTriggerVehicleMilestone}
            onGateLocked={handleGateLocked}
            onRegionEnter={handleRegionEnter}
            onPlayerEmote={handlePlayerEmote}
            onPlayerSit={handlePlayerSit}
            chatHud={{
              messages: chatMessages,
              isMultiplayer: gameState.multiplayer.mode === 'multiplayer',
              roomLabel: getCompactRoomLabel(gameState.multiplayer),
              voiceLang,
              ttsEnabled: chatTtsEnabled,
              onChangeVoiceLang: handleChangeVoiceLang,
              onToggleTts: handleToggleChatTts,
              onSendSafeMessage: handleSendSafePlayerChat,
              onShowWarning: (warn) => showToast(warn, 4200),
            }}
          />

          {!dialogOpen && (
            <TopHud
              state={gameState}
              minimapRef={minimapRef}
              onlinePlayerCount={onlinePlayerCount}
              multiplayerStatus={multiplayerStatus}
              todayPlaySeconds={todayPlaySeconds}
              activeHouseTitle={
                gameState.currentZone === 'house'
                  ? `${activeHouseView.displayName}'s House · Lv.${activeHouseView.houseProfile.houseLevel}`
                  : null
              }
              onOpenWorldMap={() => {
                AudioMgr.playSFX('click');
                setWorldMapOpen(true);
              }}
              onOpenShop={() => {
                AudioMgr.playSFX('click');
                setShopOpen(true);
              }}
              onOpenWorldQuests={() => {
                AudioMgr.playSFX('click');
                setWorldQuestsOpen(true);
              }}
              onOpenSaveExit={handleOpenSaveExit}
              onOpenPause={() => {
                AudioMgr.playSFX('click');
                setPauseOpen(true);
              }}
              onReleaseHeldItem={handleReleaseHeldItem}
            />
          )}

          {dialogOpen && activeMissionSet && activeMissionSet.lessons.length > 0 && (
            <DialogPanel
              mission={activeMissionSet}
              lessonIdx={Math.min(gameState.activeLessonIdx, activeMissionSet.lessons.length - 1)}
              rankIndex={gameState.rankIndex}
              star={gameState.star}
              buffs={activeBuffs}
              playerDisplayName={localPlayer.displayName}
              missionShieldUsed={gameState.missionShieldUsed}
              missionHintsUsed={gameState.missionHintsUsed}
              onUseMistakeShield={() =>
                setGameState((prev) => ({ ...prev, missionShieldUsed: true }))
              }
              onUseUntilHint={() =>
                setGameState((prev) => ({ ...prev, missionHintsUsed: prev.missionHintsUsed + 1 }))
              }
              onRecordMistake={() =>
                setGameState((prev) => ({ ...prev, missionMistakes: prev.missionMistakes + 1 }))
              }
              onAdvanceLesson={(nextIdx) =>
                setGameState((prev) => ({
                  ...prev,
                  activeLessonIdx: nextIdx,
                  missionInProgress: true,
                }))
              }
              onAwardLessonCoins={awardBoostedCoins}
              onMissionComplete={() => completeMainMission()}
              onClose={() => {
                setDialogOpen(false);
                VoiceMgr.stop();
                showToast(
                  `Mission #${activeMissionSet.id ?? 1} paused. Progress & coins stay saved!`,
                );
              }}
            />
          )}

          {/* Subtle Auto-saved Indicator (1.5s fade in corner) */}
          <div
            aria-live="polite"
            className={`pointer-events-none fixed right-3 z-[65] inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-slate-950/90 px-2.5 py-1 text-[11px] font-bold text-emerald-300 shadow-lg backdrop-blur-sm transition-all duration-200 sm:right-5 ${
              dialogOpen ? 'top-3' : 'top-[196px] sm:top-[188px]'
            } ${autoSavedVisible ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'}`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Auto-saved</span>
          </div>
        </section>
      )}

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed top-20 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-xl border border-sky-400/70 bg-slate-950/95 px-4 py-2 text-center text-xs font-extrabold text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      <PauseModal
        open={pauseOpen}
        state={gameState}
        onClose={() => {
          AudioMgr.playSFX('click');
          setPauseOpen(false);
        }}
        onBgmChange={(val) => {
          AudioMgr.setBgmVol(val);
          setGameState((prev) => ({ ...prev, bgmVol: val }));
        }}
        onSfxChange={(val) => {
          AudioMgr.setSfxVol(val);
          setGameState((prev) => ({ ...prev, sfxVol: val }));
        }}
        onChangeDisplayName={handleChangeDisplayName}
        onOpenEvolutions={() => {
          AudioMgr.playSFX('click');
          setEvoOpen(true);
        }}
        onSaveExit={handleOpenSaveExit}
      />

      <EvoGalleryModal
        open={evoOpen}
        activeRankIndex={gameState.rankIndex}
        completedMainMissions={gameState.completedMainMissions}
        onClose={() => {
          AudioMgr.playSFX('click');
          setEvoOpen(false);
        }}
      />

      <ShopModal
        open={shopOpen}
        state={gameState}
        closeLabel={screen === 'SPLASH' ? 'Back to Lobby' : 'Back to World'}
        onClose={() => {
          AudioMgr.playSFX('click');
          setShopOpen(false);
        }}
        onBuyItem={handleBuyShopItem}
        onToggleEquip={handleToggleEquipItem}
        onTryOnItem={handleTryShopItem}
      />

      <WardrobeModal
        open={wardrobeOpen}
        state={gameState}
        onClose={() => {
          AudioMgr.playSFX('click');
          setWardrobeOpen(false);
        }}
        onUpdateAvatarAppearance={handleUpdateAvatarAppearance}
        onToggleEquip={handleToggleEquipItem}
        onOpenShop={() => {
          setWardrobeOpen(false);
          setShopOpen(true);
        }}
      />

      <ExitSummaryModal
        open={exitSummaryOpen}
        sessionCoinsEarned={sessionCoinsEarned}
        state={gameState}
        unfinishedLessonNumber={
          dialogOpen || gameState.missionInProgress || gameState.activeLessonIdx > 0
            ? gameState.activeLessonIdx + 1
            : null
        }
        hasUnfinishedGoal={
          dialogOpen ||
          gameState.missionInProgress ||
          gameState.activeLessonIdx > 0 ||
          gameState.dailyCount < 10
        }
        onConfirmExit={handleConfirmExitToTitle}
        onCancel={() => {
          AudioMgr.playSFX('click');
          VoiceMgr.stop();
          setExitSummaryOpen(false);
        }}
      />

      <NewGameConfirmModal
        open={newGameConfirmOpen}
        state={gameState}
        onConfirmReset={handleConfirmNewGame}
        onCancel={() => {
          AudioMgr.playSFX('click');
          setNewGameConfirmOpen(false);
        }}
      />

      <BackExitConfirmModal
        open={backConfirmOpen}
        onContinuePlaying={() => {
          AudioMgr.playSFX('click');
          setBackConfirmOpen(false);
        }}
        onExitToMenu={handleConfirmExitToTitle}
      />

      <CelebrationModal
        data={celebration}
        onClose={() => {
          AudioMgr.playSFX('click');
          setCelebration(null);
        }}
      />

      <LearningCardModal
        card={learningCard}
        onSpeak={(text, voiceProfile) => {
          AudioMgr.playSFX('click');
          VoiceMgr.speak(text, 'en-US', {
            interrupt: true,
            voiceProfile: voiceProfile ?? 'robot',
          });
        }}
        onClose={() => {
          AudioMgr.playSFX('click');
          VoiceMgr.stop();
          setLearningCard(null);
        }}
      />

      <NpcChatModal
        session={activeNpcChat}
        playerDisplayName={localPlayer.displayName}
        onCompleteExchange={handleCompleteNpcExchange}
        onClose={() => {
          AudioMgr.playSFX('click');
          VoiceMgr.stop();
          setActiveNpcChat(null);
        }}
      />

      <WorldQuestsModal
        open={worldQuestsOpen}
        state={gameState}
        onClose={() => {
          AudioMgr.playSFX('click');
          setWorldQuestsOpen(false);
        }}
      />

      <WorldMapModal
        open={worldMapOpen}
        state={gameState}
        isPlaying={screen === 'PLAYING'}
        onSelectRegion={handleSelectWorldRegion}
        onClose={() => {
          AudioMgr.playSFX('click');
          setWorldMapOpen(false);
        }}
      />
    </main>
  );
}
