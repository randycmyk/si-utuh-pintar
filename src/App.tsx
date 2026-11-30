import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogPanel } from './components/DialogPanel';
import {
  CelebrationModal,
  EvoGalleryModal,
  ExitSummaryModal,
  PauseModal,
  ShopModal,
} from './components/Modals';
import { SplashScreen } from './components/SplashScreen';
import { TopHud } from './components/TopHud';
import { WorldViewport, WorldViewportHandle } from './components/WorldViewport';
import { MISSION_BANK } from './data/missions';
import {
  CelebrationData,
  InteractTarget,
  PersistedGameState,
  RANKS,
  SHOP_CATALOG,
  ScreenState,
  ShopItemId,
  UNTIL_META,
} from './types/game';
import { AudioMgr, VoiceMgr } from './utils/audio';
import {
  getInputMode,
  getInputModeLabel,
  getTodayStr,
  loadState,
  saveState,
} from './utils/storage';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('SPLASH');
  const [gameState, setGameState] = useState<PersistedGameState>(() => loadState());
  const [sessionCoinsEarned, setSessionCoinsEarned] = useState(0);

  // Modals & Overlays
  const [pauseOpen, setPauseOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [evoOpen, setEvoOpen] = useState(false);
  const [exitSummaryOpen, setExitSummaryOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);

  // Active Mission Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeMissionIdx, setActiveMissionIdx] = useState(0);
  const [lessonIdx, setLessonIdx] = useState(0);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldViewportHandle | null>(null);

  const isWorldPaused =
    pauseOpen || shopOpen || evoOpen || exitSummaryOpen || celebration !== null;

  // Keep fresh refs for AudioMgr BGM loop check
  const screenRef = useRef(screen);
  const pausedRef = useRef(isWorldPaused);
  screenRef.current = screen;
  pausedRef.current = isWorldPaused;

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

  // Persist gameState whenever it updates
  useEffect(() => {
    saveState(gameState);
  }, [gameState]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      AudioMgr.stopFocusBGM();
      VoiceMgr.stop();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const awardCoins = useCallback((amount: number) => {
    setGameState((prev) => ({ ...prev, coins: prev.coins + amount }));
    setSessionCoinsEarned((prev) => prev + amount);
  }, []);

  const handleStartAdventure = () => {
    const fresh = loadState();
    setGameState(fresh);
    setSessionCoinsEarned(0);
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    setExitSummaryOpen(false);
    setCelebration(null);
    setDialogOpen(false);

    screenRef.current = 'PLAYING';
    pausedRef.current = false;
    setScreen('PLAYING');

    AudioMgr.init(
      fresh.bgmVol,
      fresh.sfxVol,
      () => screenRef.current === 'PLAYING' && !pausedRef.current,
    );
    AudioMgr.playSFX('victory');

    VoiceMgr.speak(
      'Welcome to Spawn Island, Kenzo! Follow the yellow arrow to meet Officer Bob!',
      'en-US',
    );
    showToast('Walk to Officer Bob! Open Pause to test Ranks & Until Evolutions.', 3200);
  };

  const handleInteract = useCallback(
    (target: InteractTarget) => {
      AudioMgr.playSFX('click');

      if (target.type === 'mission_npc') {
        setActiveMissionIdx(gameState.totalMissions % MISSION_BANK.length);
        setLessonIdx(0);
        setDialogOpen(true);
      } else if (target.type === 'shop') {
        setShopOpen(true);
      } else if (target.type === 'chest') {
        if (!gameState.chestOpened) {
          setGameState((prev) => ({
            ...prev,
            chestOpened: true,
            coins: prev.coins + 20,
          }));
          setSessionCoinsEarned((prev) => prev + 20);
          AudioMgr.playSFX('coin');
          worldRef.current?.spawnBurst('chest', '#FACC15', 22);
          showToast('Found 20 LexBux in the Explorer Chest!');
          VoiceMgr.speak('Awesome! You found twenty LexBux in the treasure chest!', 'en-US');
        } else {
          showToast('Explorer Chest is already opened.');
        }
      } else if (target.type === 'bridge') {
        if (!gameState.bridgeRepaired) {
          showToast('The Signal Bridge is broken! Talk to Officer Bob nearby to fix it.');
          VoiceMgr.speak(
            'The signal bridge is broken. Talk to Officer Bob to repair it!',
            'en-US',
          );
        } else {
          showToast('The Signal Bridge is shining green! You can cross safely!');
        }
      }
    },
    [gameState.bridgeRepaired, gameState.chestOpened, gameState.totalMissions, showToast],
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
    const bonusCoins = 30 + (dailyJustFinished ? 100 : 0);

    setGameState((prev) => ({
      ...prev,
      rankIndex: nextRank,
      star: nextStar,
      missionsInStar: nextMissionsInStar,
      totalMissions: prev.totalMissions + 1,
      bridgeRepaired: true,
      coins: prev.coins + bonusCoins,
      dailyCount: nextDailyCount,
      dailyBonusClaimed: dailyJustFinished ? true : prev.dailyBonusClaimed,
      streak: nextStreak,
      lastCompletedDate: dailyJustFinished ? today : prev.lastCompletedDate,
    }));
    setSessionCoinsEarned((prev) => prev + bonusCoins);

    if (nextRank > prevRank) {
      AudioMgr.playSFX('evolve');
      worldRef.current?.spawnBurst('until', '#FACC15', 38);
    } else if (justFixedBridge) {
      AudioMgr.playSFX('bridge');
      worldRef.current?.spawnBurst('bridge', '#34D399', 36);
    } else {
      AudioMgr.playSFX('victory');
    }

    if (dailyJustFinished) {
      setCelebration({
        emoji: '🎉',
        title: 'DAILY TARGET COMPLETE!',
        desc: `Awesome job, Kenzo! You completed 10/10 missions today! Your Daily Streak is now ${nextStreak} day(s). Take a healthy rest and come back tomorrow!`,
        reward: '+30 Mission + 100 Daily Bonus LexBux!',
      });
      VoiceMgr.speak(
        'Awesome job, Kenzo! Your daily mission is complete. Take a rest, and see you tomorrow!',
        'en-US',
      );
    } else {
      setCelebration({
        emoji: justFixedBridge ? '🌉' : '🏆',
        title: justFixedBridge ? 'SIGNAL BRIDGE FIXED!' : 'MISSION COMPLETE!',
        desc: `You finished all 10 lessons! Daily Progress: ${nextDailyCount}/10 Missions Today.`,
        reward: '+30 Mission Bonus LexBux!',
      });
      VoiceMgr.speak(
        'Mission complete! Amazing work, Kenzo! You earned thirty bonus LexBux!',
        'en-US',
      );
    }
  }, [gameState]);

  const handleSwitchRank = (rank: number, star: number) => {
    setGameState((prev) => ({ ...prev, rankIndex: rank, star }));
    AudioMgr.playSFX('evolve');
    worldRef.current?.spawnBurst('until', '#FACC15', 28);
    worldRef.current?.spawnBurst('until', '#38BDF8', 18);

    const rankName = RANKS[rank];
    const uMeta = UNTIL_META[rank];
    const modeName = getInputModeLabel(getInputMode(rank, star));
    showToast(`Switched to ${rankName} ★${star} (${uMeta.ver}) · ${modeName}!`, 3000);
    VoiceMgr.speak(
      `Rank switched to ${rankName} star ${star}! Until evolved into ${uMeta.title}!`,
      'en-US',
    );
  };

  const handleBuyShopItem = (id: ShopItemId) => {
    const item = SHOP_CATALOG.find((i) => i.id === id);
    if (!item) return;

    if (gameState.coins >= item.price) {
      setGameState((prev) => ({
        ...prev,
        coins: prev.coins - item.price,
        ownedItems: prev.ownedItems.includes(id) ? prev.ownedItems : [...prev.ownedItems, id],
        equippedItems: { ...prev.equippedItems, [id]: true },
      }));
      AudioMgr.playSFX('coin');
      VoiceMgr.speak(`Awesome! You bought and equipped the ${item.name}!`, 'en-US');
    } else {
      AudioMgr.playSFX('wrong');
      showToast(`Need ${item.price - gameState.coins} more LexBux! Complete missions to earn coins.`);
      VoiceMgr.speak('You need more LexBux! Complete missions to earn more coins!', 'en-US');
    }
  };

  const handleToggleEquipItem = (id: ShopItemId) => {
    setGameState((prev) => ({
      ...prev,
      equippedItems: {
        ...prev.equippedItems,
        [id]: !prev.equippedItems[id],
      },
    }));
  };

  const handleOpenSaveExit = () => {
    AudioMgr.playSFX('click');
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    setCelebration(null);
    saveState(gameState);
    setExitSummaryOpen(true);
    VoiceMgr.speak('Great progress today, Kenzo! Your adventure is saved. See you soon!', 'en-US');
  };

  const handleConfirmExitToTitle = () => {
    AudioMgr.playSFX('click');
    saveState(gameState);
    setDialogOpen(false);
    setExitSummaryOpen(false);
    setPauseOpen(false);
    setShopOpen(false);
    setEvoOpen(false);
    AudioMgr.stopFocusBGM();
    VoiceMgr.stop();
    setScreen('SPLASH');
  };

  const activeMission = MISSION_BANK[activeMissionIdx] ?? MISSION_BANK[0];

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-slate-950">
      {screen === 'SPLASH' ? (
        <SplashScreen
          state={gameState}
          onStart={handleStartAdventure}
          onOpenEvolutions={() => {
            AudioMgr.playSFX('click');
            setEvoOpen(true);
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
          />

          <TopHud
            state={gameState}
            minimapRef={minimapRef}
            onOpenShop={() => {
              AudioMgr.playSFX('click');
              setShopOpen(true);
            }}
            onOpenSaveExit={handleOpenSaveExit}
            onOpenPause={() => {
              AudioMgr.playSFX('click');
              setPauseOpen(true);
            }}
          />

          {dialogOpen && (
            <DialogPanel
              mission={activeMission}
              lessonIdx={lessonIdx}
              rankIndex={gameState.rankIndex}
              star={gameState.star}
              onAdvanceLesson={setLessonIdx}
              onAwardLessonCoins={awardCoins}
              onMissionComplete={handleMissionComplete}
              onClose={() => {
                setDialogOpen(false);
                VoiceMgr.stop();
                showToast('Mission paused. Unfinished mission is not counted yet, coins stay saved!');
              }}
            />
          )}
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
        unfinishedLessonNumber={dialogOpen ? lessonIdx + 1 : null}
        onConfirmExit={handleConfirmExitToTitle}
        onCancel={() => {
          AudioMgr.playSFX('click');
          VoiceMgr.stop();
          setExitSummaryOpen(false);
        }}
      />

      <CelebrationModal
        data={celebration}
        onClose={() => {
          AudioMgr.playSFX('click');
          setCelebration(null);
        }}
      />
    </main>
  );
}
