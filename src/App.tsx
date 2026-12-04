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
  PauseModal,
  ShopModal,
  WorldQuestsModal,
} from './components/Modals';
import { SplashScreen } from './components/SplashScreen';
import { TopHud } from './components/TopHud';
import { WorldMapModal } from './components/WorldMapModal';
import { WorldViewport, WorldViewportHandle } from './components/WorldViewport';
import { MISSION_BANK } from './data/missions';
import {
  computeUnlockedRegions,
  getRegionById,
  getRegionForRank,
} from './data/regions';
import {
  ANIMALS_META,
  CARRY_ITEMS,
  getBuildingById,
  INTERIOR_ROOMS,
  VEHICLES,
  WORLD_QUESTS,
} from './data/world';
import {
  CelebrationData,
  InteractTarget,
  LearningCardData,
  PersistedGameState,
  RANKS,
  RIVER,
  SHOP_CATALOG,
  ScreenState,
  ShopItemId,
  UNTIL_META,
  VehicleId,
  WORLD_H,
  WorldQuestId,
  WorldRegionId,
} from './types/game';
import { AudioMgr, VoiceMgr } from './utils/audio';
import { applyCoinMultiplier, computeActiveBuffs } from './utils/buffs';
import {
  getInputMode,
  getInputModeLabel,
  getTodayStr,
  hasSavedProgress,
  loadState,
  resetSavedState,
  saveState,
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
  const [evoOpen, setEvoOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [worldQuestsOpen, setWorldQuestsOpen] = useState(false);
  const [learningCard, setLearningCard] = useState<LearningCardData | null>(null);
  const [exitSummaryOpen, setExitSummaryOpen] = useState(false);
  const [newGameConfirmOpen, setNewGameConfirmOpen] = useState(false);
  const [backConfirmOpen, setBackConfirmOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);

  // Active Mission Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeMissionIdx, setActiveMissionIdx] = useState(0);

  // Toast & Auto-saved indicator
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [autoSavedVisible, setAutoSavedVisible] = useState(false);
  const autoSaveTimerRef = useRef<number | null>(null);
  const isFirstMountRef = useRef(true);

  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldViewportHandle | null>(null);

  const activeBuffs = useMemo(
    () => computeActiveBuffs(gameState.equippedLoadout, gameState.rankIndex),
    [gameState.equippedLoadout, gameState.rankIndex],
  );

  const isWorldPaused =
    pauseOpen ||
    shopOpen ||
    evoOpen ||
    worldMapOpen ||
    worldQuestsOpen ||
    learningCard !== null ||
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
    const nextVehicles =
      curr.ridingVehicle && curr.currentZone === 'outside'
        ? {
            ...curr.vehiclePositions,
            [curr.ridingVehicle]: { x: livePos.x, y: livePos.y },
          }
        : curr.vehiclePositions;
    return {
      ...curr,
      playerX: livePos.x,
      playerY: livePos.y,
      vehiclePositions: nextVehicles,
    };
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

  // Real-time Auto-Save whenever any part of gameState changes
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    const saved = saveState(gameState);
    if (saved) {
      setHasSavedData(true);
      if (screenRef.current === 'PLAYING') {
        flashAutoSaved();
      }
    }
  }, [gameState, flashAutoSaved]);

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
      setGameState((prev) =>
        prev.playerX === snapshot.playerX && prev.playerY === snapshot.playerY
          ? prev
          : { ...prev, playerX: snapshot.playerX, playerY: snapshot.playerY },
      );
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
      if (prev.playerX === x && prev.playerY === y) return prev;
      return { ...prev, playerX: x, playerY: y };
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

      const reward = applyCoinMultiplier(quest.rewardCoins, activeBuffs.coinBonusPct);
      setGameState((prev) => {
        if (prev.completedWorldQuests.includes(questId)) return prev;
        return {
          ...prev,
          completedWorldQuests: [...prev.completedWorldQuests, questId],
          coins: prev.coins + reward,
          heldItem: consumeHeldItem ? null : prev.heldItem,
        };
      });
      setSessionCoinsEarned((prev) => prev + reward);
      AudioMgr.playSFX('victory');
      worldRef.current?.spawnBurst('player', '#34D399', 26);
      worldRef.current?.spawnBurst('player', '#FACC15', 18);
      showToast(`Quest Selesai: ${quest.titleEn}! (+${reward} LexBux)`, 3800);
      VoiceMgr.speak(
        `Awesome job, Kenzo! You completed the quest: ${quest.titleEn}! You earned ${reward} LexBux!`,
        'en-US',
        { interrupt: true },
      );
      return true;
    },
    [activeBuffs.coinBonusPct, showToast],
  );

  const handleExitVehicle = useCallback(() => {
    const curr = gameStateRef.current;
    if (!curr.ridingVehicle) return;
    const vId = curr.ridingVehicle;
    const vMeta = VEHICLES[vId];
    const livePos = worldRef.current?.getPlayerPosition() ?? { x: curr.playerX, y: curr.playerY };

    AudioMgr.playSFX('click');

    if (vId === 'boat') {
      const boatX = Math.max(RIVER.x + 18, Math.min(RIVER.x + RIVER.w - 18, livePos.x));
      const boatY = Math.max(65, Math.min(WORLD_H - 55, livePos.y));
      const landingEast = livePos.x >= RIVER.x + RIVER.w / 2;
      const landX = landingEast ? RIVER.x + RIVER.w + 34 : RIVER.x - 34;
      const landY = Math.max(70, Math.min(WORLD_H - 60, boatY));

      worldRef.current?.teleportPlayer(landX, landY, landingEast ? 'right' : 'left');
      setGameState((prev) => ({
        ...prev,
        ridingVehicle: null,
        playerX: landX,
        playerY: landY,
        vehiclePositions: {
          ...prev.vehiclePositions,
          boat: { x: boatX, y: boatY },
        },
      }));
      showToast(
        landingEast ? 'Mendarat di East Island!' : 'Turun dari Wooden Boat ke daratan Barat!',
        2600,
      );
      if (landingEast && !curr.completedWorldQuests.includes('boat_to_east_island')) {
        completeWorldQuest('boat_to_east_island');
      }
      return;
    }

    setGameState((prev) => ({
      ...prev,
      ridingVehicle: null,
      vehiclePositions: {
        ...prev.vehiclePositions,
        [vId]: { x: livePos.x, y: livePos.y },
      },
    }));
    showToast(`Turun dari ${vMeta.nameEn}!`, 2200);
  }, [completeWorldQuest, showToast]);

  const handleTriggerVehicleMilestone = useCallback(
    (milestone: 'bike_to_school' | 'boat_to_east_island') => {
      completeWorldQuest(milestone);
    },
    [completeWorldQuest],
  );

  const launchAdventure = useCallback(
    (targetState: PersistedGameState, isResuming: boolean) => {
      setGameState(targetState);
      setSessionCoinsEarned(0);
      setPauseOpen(false);
      setShopOpen(false);
      setEvoOpen(false);
      setWorldMapOpen(false);
      setWorldQuestsOpen(false);
      setLearningCard(null);
      setExitSummaryOpen(false);
      setNewGameConfirmOpen(false);
      setBackConfirmOpen(false);
      setCelebration(null);
      setDialogOpen(false);

      screenRef.current = 'PLAYING';
      pausedRef.current = false;
      setScreen('PLAYING');

      // Ensure state is immediately persisted and arm mobile Back button trap
      saveState(targetState);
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
        targetState.bgmVol,
        targetState.sfxVol,
        () => screenRef.current === 'PLAYING' && !pausedRef.current,
      );
      AudioMgr.playSFX('victory');

      if (isResuming) {
        VoiceMgr.speak(
          'Welcome back to Spawn Island, Kenzo! Your adventure continues right where you left off!',
          'en-US',
          { interrupt: true },
        );
        if (targetState.missionInProgress || targetState.activeLessonIdx > 0) {
          showToast(
            `Sesi dilanjutkan! Misi aktif siap dilanjutkan dari Lesson ${targetState.activeLessonIdx + 1}/10 di Officer Bob.`,
            3400,
          );
        } else {
          showToast('Melanjutkan sesi petualangan terakhirmu! Semua progres otomatis tersimpan.', 3000);
        }
      } else {
        VoiceMgr.speak(
          'Welcome to Spawn Island, Kenzo! Follow the yellow arrow to meet Officer Bob!',
          'en-US',
          { interrupt: true },
        );
        showToast('Walk to Officer Bob! Open Shop or Pause to equip gear & test Evolutions.', 3200);
      }
    },
    [showToast],
  );

  const handleContinueAdventure = () => {
    const fresh = loadState();
    launchAdventure(fresh, hasSavedData);
  };

  const handleConfirmNewGame = () => {
    AudioMgr.playSFX('click');
    const fresh = resetSavedState();
    launchAdventure(fresh, false);
  };

  const handleInteract = useCallback(
    (target: InteractTarget) => {
      AudioMgr.playSFX('click');
      const curr = gameStateRef.current;

      if (target.type === 'enter_building') {
        const building = getBuildingById(target.zone);
        const room = INTERIOR_ROOMS[target.zone];
        setGameState((prev) => {
          const nextVehicles = { ...prev.vehiclePositions };
          if (prev.ridingVehicle && prev.ridingVehicle !== 'boat') {
            nextVehicles[prev.ridingVehicle] = {
              x: building.spawnOutsideX + 42,
              y: building.spawnOutsideY + 10,
            };
          }
          return {
            ...prev,
            currentZone: target.zone,
            outsideX: building.spawnOutsideX,
            outsideY: building.spawnOutsideY,
            playerX: room.spawnX,
            playerY: room.spawnY,
            ridingVehicle: null,
            vehiclePositions: nextVehicles,
          };
        });
        showToast(`Masuk ke ${building.nameEn} (${building.nameId})!`);
        VoiceMgr.speak(`Welcome inside ${building.nameEn}!`, 'en-US', { interrupt: true });
        return;
      }

      if (target.type === 'exit_building') {
        setGameState((prev) => ({
          ...prev,
          currentZone: 'outside',
          playerX: prev.outsideX,
          playerY: prev.outsideY,
        }));
        showToast('Keluar ke Spawn Island!');
        return;
      }

      if (target.type === 'furniture') {
        if (curr.currentZone === 'outside') return;
        const room = INTERIOR_ROOMS[curr.currentZone];
        const furn = room.furniture.find((f) => f.id === target.furnitureId);
        if (!furn) return;
        setLearningCard({
          category: 'Furniture',
          titleEn: furn.nameEn,
          titleId: furn.nameId,
          sentenceEn: furn.sentenceEn,
          sentenceId: furn.sentenceId,
          badge: room.titleEn,
        });
        VoiceMgr.speak(`${furn.nameEn}. ${furn.sentenceEn}`, 'en-US', { interrupt: true });
        return;
      }

      if (target.type === 'pickup_item') {
        const itemMeta = CARRY_ITEMS[target.itemId];
        const prevItem = curr.heldItem;
        setGameState((prev) => ({
          ...prev,
          heldItem: target.itemId,
        }));
        AudioMgr.playSFX('coin');
        worldRef.current?.spawnBurst('player', itemMeta.color, 16);
        if (prevItem && prevItem !== target.itemId) {
          const oldMeta = CARRY_ITEMS[prevItem];
          showToast(
            `Benda diganti: ${oldMeta.nameEn} → ${itemMeta.nameEn} (${itemMeta.nameId})!`,
            3200,
          );
        } else {
          showToast(`Memegang: ${itemMeta.nameEn} (${itemMeta.nameId})!`, 2800);
        }
        VoiceMgr.speak(`You took the ${itemMeta.nameEn}! ${itemMeta.sentenceEn}`, 'en-US', {
          interrupt: true,
        });
        return;
      }

      if (target.type === 'ride_vehicle') {
        const vMeta = VEHICLES[target.vehicleId];
        const vPos = curr.vehiclePositions[target.vehicleId];
        worldRef.current?.teleportPlayer(vPos.x, vPos.y, 'right');
        setGameState((prev) => ({
          ...prev,
          ridingVehicle: target.vehicleId,
          playerX: vPos.x,
          playerY: vPos.y,
        }));
        showToast(`Naik ${vMeta.nameEn} (+${vMeta.speedBonusPct}% Kecepatan)!`, 2800);
        VoiceMgr.speak(vMeta.sentenceEn, 'en-US', { interrupt: true });
        return;
      }

      if (target.type === 'animal') {
        const meta = ANIMALS_META[target.animalId];
        if (
          target.animalId === 'horse' &&
          curr.heldItem === 'apple' &&
          !curr.completedWorldQuests.includes('feed_horse_apple')
        ) {
          completeWorldQuest('feed_horse_apple', true);
          return;
        }
        setLearningCard({
          category: 'Animal',
          titleEn: meta.nameEn,
          titleId: meta.nameId,
          sentenceEn: meta.sentenceEn,
          sentenceId: meta.sentenceId,
          badge: meta.soundEn,
        });
        VoiceMgr.speak(`${meta.nameEn}! ${meta.sentenceEn}`, 'en-US', { interrupt: true });
        return;
      }

      if (target.type === 'interior_npc') {
        if (target.npcId === 'teacher') {
          if (
            curr.heldItem === 'apple' &&
            !curr.completedWorldQuests.includes('apple_to_teacher')
          ) {
            completeWorldQuest('apple_to_teacher', true);
            return;
          }
          const appleQuestDone = curr.completedWorldQuests.includes('apple_to_teacher');
          const msgEn = appleQuestDone
            ? 'Thank you for the fresh apple, Kenzo! Keep practicing English every day!'
            : 'Hello Kenzo! Welcome to Smart School! Could you bring me a red Apple from Town Market?';
          const msgId = appleQuestDone
            ? 'Terima kasih atas apel segarnya, Kenzo! Terus berlatih Bahasa Inggris setiap hari!'
            : 'Halo Kenzo! Selamat datang di Smart School! Bisakah kamu membawakan Apple merah dari Town Market?';
          setLearningCard({
            category: 'NPC',
            titleEn: 'Ms. Clara',
            titleId: 'Guru Bahasa Inggris',
            sentenceEn: msgEn,
            sentenceId: msgId,
            badge: 'Smart School',
          });
          VoiceMgr.speak(msgEn, 'en-US', { interrupt: true });
          return;
        }

        if (target.npcId === 'shopkeeper') {
          if (
            curr.heldItem === 'blue_book' &&
            !curr.completedWorldQuests.includes('book_to_market')
          ) {
            completeWorldQuest('book_to_market', true);
            return;
          }
          setShopOpen(true);
          return;
        }
      }

      if (target.type === 'mission_npc') {
        if (
          curr.heldItem === 'wrench' &&
          !curr.completedWorldQuests.includes('wrench_to_bob')
        ) {
          completeWorldQuest('wrench_to_bob', true);
          return;
        }
        const missionIdx = curr.totalMissions % MISSION_BANK.length;
        setActiveMissionIdx(missionIdx);
        setGameState((prev) =>
          prev.missionInProgress ? prev : { ...prev, missionInProgress: true },
        );
        setDialogOpen(true);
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
          AudioMgr.playSFX('coin');
          worldRef.current?.spawnBurst('chest', '#FACC15', 22);
          showToast(`Found ${chestCoins} LexBux in the Explorer Chest!`);
          VoiceMgr.speak(
            `Awesome! You found ${chestCoins} LexBux in the treasure chest!`,
            'en-US',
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
          );
        } else {
          showToast('The Signal Bridge is shining green! You can cross safely!');
        }
      }
    },
    [activeBuffs.coinBonusPct, completeWorldQuest, showToast],
  );

  const handleMissionComplete = useCallback(() => {
    setDialogOpen(false);

    const prevRank = gameState.rankIndex;
    let nextRank = gameState.rankIndex;
    let nextStar = gameState.star;
    let nextMissionsInStar = gameState.missionsInStar + 1;

    if (nextMissionsInStar >= 100) {
      nextMissionsInStar = 0;
      if (nextStar < 5) {
        nextStar += 1;
      } else if (nextRank < RANKS.length - 1) {
        nextRank += 1;
        nextStar = 1;
      }
    }

    const justFixedBridge = !gameState.bridgeRepaired;
    const nextDailyCount = gameState.dailyCount + 1;
    const dailyJustFinished = nextDailyCount >= 10 && !gameState.dailyBonusClaimed;
    const today = getTodayStr();
    const nextStreak =
      dailyJustFinished && gameState.lastCompletedDate !== today
        ? gameState.streak + 1
        : gameState.streak;

    const isPerfect = gameState.missionMistakes === 0;
    const perfectBonusBase = isPerfect ? activeBuffs.perfectMissionBonus : 0;

    const missionCoins = applyCoinMultiplier(30, activeBuffs.coinBonusPct);
    const perfectCoins =
      perfectBonusBase > 0 ? applyCoinMultiplier(perfectBonusBase, activeBuffs.coinBonusPct) : 0;
    const dailyCoins = dailyJustFinished ? applyCoinMultiplier(100, activeBuffs.coinBonusPct) : 0;
    const totalBonusCoins = missionCoins + perfectCoins + dailyCoins;

    const nextTotalMissions = gameState.totalMissions + 1;
    const nextUnlockedRegions = computeUnlockedRegions(
      nextRank,
      nextTotalMissions,
      gameState.unlockedRegions,
      true,
    );
    const newlyUnlockedIds = nextUnlockedRegions.filter(
      (id) => !gameState.unlockedRegions.includes(id),
    );
    const newestUnlockedRegion =
      newlyUnlockedIds.length > 0
        ? getRegionById(newlyUnlockedIds[newlyUnlockedIds.length - 1])
        : null;

    setGameState((prev) => ({
      ...prev,
      rankIndex: nextRank,
      star: nextStar,
      missionsInStar: nextMissionsInStar,
      totalMissions: prev.totalMissions + 1,
      activeLessonIdx: 0,
      missionInProgress: false,
      missionMistakes: 0,
      missionShieldUsed: false,
      missionHintsUsed: 0,
      bridgeRepaired: true,
      coins: prev.coins + totalBonusCoins,
      dailyCount: nextDailyCount,
      dailyBonusClaimed: dailyJustFinished ? true : prev.dailyBonusClaimed,
      streak: nextStreak,
      lastCompletedDate: dailyJustFinished ? today : prev.lastCompletedDate,
      unlockedRegions: nextUnlockedRegions,
      currentRegion: newestUnlockedRegion ? newestUnlockedRegion.id : prev.currentRegion,
    }));
    setSessionCoinsEarned((prev) => prev + totalBonusCoins);

    if (newestUnlockedRegion) {
      showToast(`🗺️ Wilayah Baru Terbuka: ${newestUnlockedRegion.name}!`, 4200);
    }

    if (nextRank > prevRank || newestUnlockedRegion) {
      AudioMgr.playSFX('evolve');
      worldRef.current?.spawnBurst('until', '#FACC15', 38);
    } else if (justFixedBridge) {
      AudioMgr.playSFX('bridge');
      worldRef.current?.spawnBurst('bridge', '#34D399', 36);
    } else {
      AudioMgr.playSFX('victory');
    }

    const rewardParts = [`+${missionCoins} Mission`];
    if (perfectCoins > 0) rewardParts.push(`+${perfectCoins} Perfect (Until v3.0+)`);
    if (dailyCoins > 0) rewardParts.push(`+${dailyCoins} Daily Bonus`);
    const rewardSummary = `${rewardParts.join(' · ')} LexBux!`;

    if (dailyJustFinished) {
      setCelebration({
        emoji: '🎉',
        title: 'DAILY TARGET COMPLETE!',
        desc: `Awesome job, Kenzo! You completed 10/10 missions today! Your Daily Streak is now ${nextStreak} day(s). Take a healthy rest and come back tomorrow!`,
        reward: rewardSummary,
      });
      VoiceMgr.speak(
        'Awesome job, Kenzo! Your daily mission is complete. Take a rest, and see you tomorrow!',
        'en-US',
      );
    } else {
      setCelebration({
        emoji: isPerfect && perfectCoins > 0 ? '🌟' : justFixedBridge ? '🌉' : '🏆',
        title: justFixedBridge
          ? 'SIGNAL BRIDGE FIXED!'
          : isPerfect && perfectCoins > 0
            ? 'PERFECT MISSION!'
            : 'MISSION COMPLETE!',
        desc: `You finished all 10 lessons${isPerfect ? ' with ZERO mistakes!' : '!'} Daily Progress: ${nextDailyCount}/10 Missions Today.`,
        reward: rewardSummary,
      });
      VoiceMgr.speak(
        `Mission complete! Amazing work, Kenzo! You earned ${totalBonusCoins} bonus LexBux!`,
        'en-US',
      );
    }
  }, [activeBuffs.coinBonusPct, activeBuffs.perfectMissionBonus, gameState]);

  const handleSwitchRank = (rank: number, star: number) => {
    const targetRegion = getRegionForRank(rank);
    setGameState((prev) => ({
      ...prev,
      rankIndex: rank,
      star,
      missionHintsUsed: 0,
      unlockedRegions: computeUnlockedRegions(rank, prev.totalMissions, [], false),
      currentRegion: targetRegion.id,
    }));
    AudioMgr.playSFX('evolve');
    worldRef.current?.spawnBurst('until', '#FACC15', 28);
    worldRef.current?.spawnBurst('until', '#38BDF8', 18);

    const rankName = RANKS[rank];
    const uMeta = UNTIL_META[rank];
    const modeName = getInputModeLabel(getInputMode(rank, star));
    showToast(
      `${rankName} ★${star} · Peta: ${targetRegion.name} · ${uMeta.ver} · ${modeName}`,
      3600,
    );
    VoiceMgr.speak(
      `Rank switched to ${rankName} star ${star}! Welcome to ${targetRegion.name}!`,
      'en-US',
      { interrupt: true },
    );
  };

  const handleSelectWorldRegion = (regionId: WorldRegionId) => {
    const curr = gameStateRef.current;
    if (!curr.unlockedRegions.includes(regionId)) return;
    const region = getRegionById(regionId);

    setWorldMapOpen(false);
    setGameState((prev) => ({
      ...prev,
      currentRegion: regionId,
      ...(screenRef.current === 'PLAYING'
        ? {
            currentZone: 'outside',
            playerX: region.spawnX,
            playerY: region.spawnY,
            outsideX: region.spawnX,
            outsideY: region.spawnY,
            ridingVehicle: null,
          }
        : {}),
    }));

    if (screenRef.current === 'PLAYING') {
      worldRef.current?.teleportPlayer(region.spawnX, region.spawnY, 'down');
      worldRef.current?.spawnBurst('player', region.badgeColor, 24);
      VoiceMgr.speak(`Welcome to ${region.name}, Kenzo!`, 'en-US', { interrupt: true });
    }
    showToast(`Peta Aktif: ${region.name} (${region.rankName})`, 2800);
  };

  const handleBuyShopItem = (id: ShopItemId) => {
    const item = SHOP_CATALOG.find((i) => i.id === id);
    if (!item) return;

    if (gameState.coins >= item.price) {
      setGameState((prev) => ({
        ...prev,
        coins: prev.coins - item.price,
        ownedItems: prev.ownedItems.includes(id) ? prev.ownedItems : [...prev.ownedItems, id],
        equippedLoadout: {
          ...prev.equippedLoadout,
          [item.category]: id,
        },
      }));
      AudioMgr.playSFX('coin');
      showToast(`${item.name} dipakai! (${item.buffLabel})`);
      VoiceMgr.speak(`Awesome! You bought and equipped the ${item.name}!`, 'en-US');
    } else {
      AudioMgr.playSFX('wrong');
      showToast(`Need ${item.price - gameState.coins} more LexBux! Complete missions to earn coins.`);
      VoiceMgr.speak('You need more LexBux! Complete missions to earn more coins!', 'en-US');
    }
  };

  const handleToggleEquipItem = (id: ShopItemId) => {
    const item = SHOP_CATALOG.find((i) => i.id === id);
    if (!item) return;

    setGameState((prev) => {
      const isEquipped = prev.equippedLoadout[item.category] === id;
      return {
        ...prev,
        equippedLoadout: {
          ...prev.equippedLoadout,
          [item.category]: isEquipped ? null : id,
        },
      };
    });
  };

  const handleOpenSaveExit = () => {
    AudioMgr.playSFX('click');
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    setWorldMapOpen(false);
    setWorldQuestsOpen(false);
    setLearningCard(null);
    setBackConfirmOpen(false);
    setCelebration(null);
    const snapshot = flushSaveNow(true);
    setGameState(snapshot);
    setExitSummaryOpen(true);
    VoiceMgr.speak('Great progress today, Kenzo! Your adventure is saved. See you soon!', 'en-US');
  };

  const handleConfirmExitToTitle = () => {
    AudioMgr.playSFX('click');
    const snapshot = flushSaveNow(false);
    setGameState(snapshot);
    setDialogOpen(false);
    setExitSummaryOpen(false);
    setBackConfirmOpen(false);
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    setWorldMapOpen(false);
    setWorldQuestsOpen(false);
    setLearningCard(null);
    setCelebration(null);
    AudioMgr.stopFocusBGM();
    VoiceMgr.stop();
    screenRef.current = 'SPLASH';
    setScreen('SPLASH');
  };

  const activeMission = MISSION_BANK[activeMissionIdx] ?? MISSION_BANK[0];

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
        />
      ) : (
        <section className="relative h-full w-full overflow-hidden">
          <WorldViewport
            ref={worldRef}
            state={gameState}
            paused={isWorldPaused}
            dialogOpen={dialogOpen}
            minimapRef={minimapRef}
            onInteract={handleInteract}
            onPositionChange={handlePositionChange}
            onExitVehicle={handleExitVehicle}
            onVehicleMove={handleVehicleMove}
            onTriggerVehicleMilestone={handleTriggerVehicleMilestone}
          />

          {!dialogOpen && (
            <TopHud
              state={gameState}
              minimapRef={minimapRef}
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
            />
          )}

          {dialogOpen && (
            <DialogPanel
              mission={activeMission}
              lessonIdx={gameState.activeLessonIdx}
              rankIndex={gameState.rankIndex}
              star={gameState.star}
              buffs={activeBuffs}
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
              onMissionComplete={handleMissionComplete}
              onClose={() => {
                setDialogOpen(false);
                VoiceMgr.stop();
                showToast(
                  `Mission paused at Lesson ${gameState.activeLessonIdx + 1}/10. Progress & coins stay saved!`,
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
        onSwitchRank={handleSwitchRank}
        onOpenEvolutions={() => {
          AudioMgr.playSFX('click');
          setEvoOpen(true);
        }}
        onSaveExit={handleOpenSaveExit}
      />

      <EvoGalleryModal
        open={evoOpen}
        activeRankIndex={gameState.rankIndex}
        onClose={() => {
          AudioMgr.playSFX('click');
          setEvoOpen(false);
        }}
      />

      <ShopModal
        open={shopOpen}
        state={gameState}
        onClose={() => {
          AudioMgr.playSFX('click');
          setShopOpen(false);
        }}
        onBuyItem={handleBuyShopItem}
        onToggleEquip={handleToggleEquipItem}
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
        onSpeak={(text) => {
          AudioMgr.playSFX('click');
          VoiceMgr.speak(text, 'en-US', { interrupt: true });
        }}
        onClose={() => {
          AudioMgr.playSFX('click');
          VoiceMgr.stop();
          setLearningCard(null);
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
