import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { GameSim } from './engine/sim';
import { ACHIEVEMENT_BY_ID, ITEM_BY_ID } from './data';
import type {
  AimMode,
  CharacterId,
  CosmeticId,
  CosmeticSpec,
  DangerLevel,
  HudSnapshot,
  StatDeltaPreview,
  WeaponId,
} from './engine/sim/types';
import { ArenaRenderer } from './engine/render';
import { AudioEngine, type MusicTrackId } from './engine/audio';
import { InputManager } from './engine/input';
import { getTranslations } from './i18n';
import type { Locale } from './i18n/types';
import {
  isFirebaseConfigured,
  saveRunRecordAndUpdateProfile,
  signInWithGoogle,
  signOutUser,
  submitLeaderboardEntry,
  subscribeAuthenticatedUserData,
  type PlayerProfileDoc,
  type RunRecordDoc,
} from './cloud';
import {
  AchievementsModal,
  BossIntroCutscene,
  CombatHud,
  LeaderboardModal,
  PauseModal,
  PostWaveModals,
  RunSetupModal,
  RunSummaryModal,
  SettingsModal,
  ShopScreen,
  TitleScreen,
  TouchControls,
  type GameSettings,
} from './ui';

const FIXED_DT = 1 / 60;
const HUD_SYNC_INTERVAL_SEC = 0.1;
const SETTINGS_STORAGE_KEY = 'brotato_hd_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.8,
  bgmVolume: 0.55,
  sfxVolume: 0.8,
  isMuted: false,
  aimMode: 'auto',
  locale: 'zh',
  sandboxUnlockAll: false,
  screenShake: true,
  showFps: false,
  showTouchControls: false,
  enableCutscenes: true,
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      locale: parsed.locale === 'en' ? 'en' : 'zh',
      aimMode: parsed.aimMode === 'manual' ? 'manual' : 'auto',
      enableCutscenes: parsed.enableCutscenes !== false,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const t = useMemo(() => getTranslations(settings.locale), [settings.locale]);

  const simRef = useRef<GameSim | null>(null);
  if (!simRef.current) {
    simRef.current = new GameSim();
  }
  const rendererRef = useRef<ArenaRenderer | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const inputRef = useRef<InputManager | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const lastMusicTrackRef = useRef<MusicTrackId | null>(null);
  const lastAimModeRef = useRef<AimMode>(settings.aimMode);

  const cosmeticSpecs = useMemo(() => {
    const map: Partial<Record<CosmeticId, CosmeticSpec>> = {};
    for (const item of Object.values(ITEM_BY_ID)) {
      if (item.cosmetic) {
        map[item.id as CosmeticId] = item.cosmetic;
      }
    }
    return map;
  }, []);

  const [hud, setHud] = useState<HudSnapshot>(() => simRef.current!.getHudSnapshot());
  const [fps, setFps] = useState(60);
  const [entityCount, setEntityCount] = useState(0);

  // Modal overlays (independent of RunPhase)
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showBossCutscene, setShowBossCutscene] = useState(false);
  const bossCutsceneActiveRef = useRef(false);
  const bossCutscenePlayedRunRef = useRef(false);

  // Cloud auth & profile state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfileDoc | null>(null);
  const [runRecords, setRunRecords] = useState<RunRecordDoc[]>([]);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [standaloneAuthUrl, setStandaloneAuthUrl] = useState<string | null>(null);

  // Run submission state
  const [submittedRun, setSubmittedRun] = useState(false);
  const [submittingRun, setSubmittingRun] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Persist non-PII preferences
  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const syncHudNow = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    setHud(sim.getHudSnapshot());
  }, []);

  // Sync audio & renderer settings
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.setVolumes(settings.masterVolume, settings.bgmVolume, settings.sfxVolume);
      audio.setMuted(settings.isMuted);
    }
    const sim = simRef.current;
    if (sim) {
      sim.getState().isMuted = settings.isMuted;
    }
    const input = inputRef.current;
    lastAimModeRef.current = settings.aimMode;
    if (input && input.getAimMode() !== settings.aimMode) {
      input.setAimMode(settings.aimMode);
    }
    rendererRef.current?.setSettings({
      screenShake: settings.screenShake,
      // CombatHud renders the FPS/ENT badge cleanly below top-right controls
      showFps: false,
    });
  }, [settings]);

  // Auth + scoped profile/runRecords listener (strictly inside onAuthStateChanged)
  useEffect(() => {
    const unsub = subscribeAuthenticatedUserData({
      onAuthUser: (user) => {
        setAuthUser(user);
        if (user) {
          setAuthMessage(null);
          setStandaloneAuthUrl(null);
        }
      },
      onProfile: (nextProfile) => {
        setProfile(nextProfile);
        if (nextProfile && simRef.current) {
          const st = simRef.current.getState();
          st.unlockedAchievementIds = Array.from(
            new Set([
              ...st.unlockedAchievementIds,
              ...nextProfile.unlockedAchievementIds,
            ]),
          );
        }
      },
      onRunRecords: (rows) => setRunRecords(rows),
      onError: (err) => {
        console.warn('Cloud sync warning:', err);
      },
    });
    return unsub;
  }, []);

  // Mount Canvas Renderer, Audio, Input, and fixed-60Hz RAF loop
  useEffect(() => {
    const host = canvasHostRef.current;
    const sim = simRef.current;
    if (!host || !sim) return;

    const renderer = new ArenaRenderer();
    const audio = new AudioEngine();
    const input = new InputManager();
    rendererRef.current = renderer;
    audioRef.current = audio;
    inputRef.current = input;

    renderer.setCosmeticSpecs(cosmeticSpecs);
    audio.setVolumes(settings.masterVolume, settings.bgmVolume, settings.sfxVolume);
    audio.setMuted(settings.isMuted);
    input.setAimMode(settings.aimMode);
    lastAimModeRef.current = settings.aimMode;
    input.attach(host);

    const onUserInteract = () => {
      if (!audio.isRunning()) {
        audio.unlock();
        if (lastMusicTrackRef.current) {
          audio.playMusic(lastMusicTrackRef.current);
        }
      }
    };
    window.addEventListener('pointerdown', onUserInteract, { passive: true });
    window.addEventListener('keydown', onUserInteract, { passive: true });
    window.addEventListener('touchstart', onUserInteract, { passive: true });

    let cancelled = false;
    let rafId = 0;

    const handleResize = () => {
      renderer.resize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    void renderer.mount(host).then(() => {
      if (cancelled) return;
      renderer.setCosmeticSpecs(cosmeticSpecs);
      renderer.setSettings({
        screenShake: settings.screenShake,
        showFps: false,
      });
      handleResize();
    });

    let lastTime = performance.now();
    let accumulator = 0;
    let hudTimer = 0;
    let prevPhase = sim.getState().phase;
    let smoothFps = 60;

    const loop = (now: number) => {
      if (cancelled) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      if (dt > 0.0001) {
        smoothFps = smoothFps * 0.92 + (1 / dt) * 0.08;
      }

      const playerScreen = renderer.getScreenPlayerPos();
      const polled = input.poll(playerScreen.x, playerScreen.y);

      const polledAim = input.getAimMode();
      if (polledAim !== lastAimModeRef.current) {
        lastAimModeRef.current = polledAim;
        updateSettings({ aimMode: polledAim });
      }

      if (polled.pausePressed) {
        const curPhase = sim.getState().phase;
        if (curPhase === 'COMBAT') {
          sim.setPhase('PAUSED');
        } else if (curPhase === 'PAUSED') {
          sim.setPhase('COMBAT');
        }
      }

      sim.setInput({
        ...polled,
        pausePressed: false,
      });

      if (bossCutsceneActiveRef.current) {
        accumulator = 0;
      } else {
        accumulator += dt;
        while (accumulator >= FIXED_DT) {
          sim.step(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      }

      const alpha = accumulator / FIXED_DT;
      const state = sim.getState();

      // Update background music based on phase / boss presence
      const hasBoss = state.enemies.some((e) => e.kind === 'boss');
      const targetTrack: MusicTrackId =
        state.phase === 'COMBAT' ? (hasBoss ? 'boss' : 'combat') : 'menu_shop';
      if (lastMusicTrackRef.current !== targetTrack) {
        lastMusicTrackRef.current = targetTrack;
        audio.playMusic(targetTrack);
      }

      // Render world
      renderer.render(state, alpha, dt);

      // Drain audio events
      const audioEvents = sim.drainAudioEvents();
      if (audioEvents.length > 0) {
        audio.processEvents(audioEvents);
      }

      // 10Hz HUD snapshot throttling (+ immediate push on phase change)
      hudTimer += dt;
      if (state.phase !== prevPhase || hudTimer >= HUD_SYNC_INTERVAL_SEC) {
        prevPhase = state.phase;
        hudTimer = 0;
        setHud(sim.getHudSnapshot());
        setFps(smoothFps);
        setEntityCount(
          state.enemies.length +
            state.projectiles.length +
            state.pickups.length +
            state.structures.length,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', onUserInteract);
      window.removeEventListener('keydown', onUserInteract);
      window.removeEventListener('touchstart', onUserInteract);
      input.detach();
      audio.dispose();
      renderer.destroy();
      rendererRef.current = null;
      audioRef.current = null;
      inputRef.current = null;
    };
    // Mount engine loop once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auth helpers
  const handleSignIn = useCallback(async () => {
    setAuthMessage(null);
    setStandaloneAuthUrl(null);
    const res = await signInWithGoogle();
    if (res.redirectedToLocalhost) return;
    if (res.needsStandaloneLink && res.standaloneUrl) {
      setStandaloneAuthUrl(res.standaloneUrl);
    }
    if (res.errorMessage && !res.user) {
      setAuthMessage(
        settings.locale === 'zh'
          ? '登录弹窗被拦截或未完成，请在独立浏览器中打开再试。'
          : 'Sign-in popup was blocked or closed. Use the link below to open in browser.',
      );
    }
  }, [settings.locale]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setProfile(null);
    setRunRecords([]);
    setAuthMessage(null);
  }, []);

  // Unlocked progression
  const unlockedCharacterIds = useMemo(() => {
    const merged = new Set<string>([
      'well_rounded',
      'ranger',
      'brawler',
      'crazy',
      'loud',
      ...(profile?.unlockedCharacterIds ?? []),
    ]);
    return Array.from(merged);
  }, [profile]);

  const unlockedAchievementIds = useMemo(() => {
    const merged = new Set<string>([
      ...(profile?.unlockedAchievementIds ?? []),
      ...hud.newlyUnlockedAchievements,
    ]);
    return Array.from(merged);
  }, [profile, hud.newlyUnlockedAchievements]);

  const highestDangerUnlocked: DangerLevel = (profile?.highestDanger ?? 0) as DangerLevel;

  // Game actions
  const handleStartRun = useCallback(
    (characterId: CharacterId, startingWeaponId: WeaponId, dangerLevel: DangerLevel) => {
      const sim = simRef.current;
      if (!sim) return;
      audioRef.current?.unlock();
      setSubmittedRun(false);
      setSubmitError(null);
      bossCutscenePlayedRunRef.current = false;
      bossCutsceneActiveRef.current = false;
      setShowBossCutscene(false);
      sim.startRun(characterId, startingWeaponId, dangerLevel, settings.sandboxUnlockAll);
      sim.getState().isMuted = settings.isMuted;
      syncHudNow();
    },
    [settings.isMuted, settings.sandboxUnlockAll, syncHudNow],
  );

  const handleRetryRun = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    const prevChar = hud.characterId;
    const prevDanger = hud.dangerLevel;
    const prevWeapon = hud.weapons[0]?.defId ?? 'pistol';
    handleStartRun(prevChar, prevWeapon, prevDanger);
  }, [hud.characterId, hud.dangerLevel, hud.weapons, handleStartRun]);

  const handleSubmitRunToCloud = useCallback(async () => {
    if (!isFirebaseConfigured || submittingRun || submittedRun) return;
    setSubmittingRun(true);
    setSubmitError(null);
    setStandaloneAuthUrl(null);
    try {
      let currentUser = authUser;
      if (!currentUser) {
        const res = await signInWithGoogle();
        if (res.redirectedToLocalhost) {
          setSubmittingRun(false);
          return;
        }
        if (res.needsStandaloneLink && res.standaloneUrl) {
          setStandaloneAuthUrl(res.standaloneUrl);
        }
        if (!res.user) {
          setSubmitError(
            settings.locale === 'zh'
              ? '需要登录 Google 账号后才能提交排行榜。'
              : 'Sign in with Google to save your run and submit your score.',
          );
          setSubmittingRun(false);
          return;
        }
        currentUser = res.user;
      }

      const sim = simRef.current;
      if (!sim) return;
      const snap = sim.getHudSnapshot();
      const victory = snap.phase === 'VICTORY' || snap.telemetry.wavesCleared >= 20;
      const finalWeaponIds = snap.weapons.map((w) => w.defId);
      const finalItemCount = snap.items.reduce((sum, it) => sum + it.count, 0);

      const mergedAchievements = Array.from(
        new Set([
          ...(profile?.unlockedAchievementIds ?? []),
          ...snap.newlyUnlockedAchievements,
        ]),
      );
      const mergedCharacters = Array.from(
        new Set<CharacterId>([
          ...(unlockedCharacterIds as CharacterId[]),
          ...mergedAchievements
            .map((id) => ACHIEVEMENT_BY_ID[id]?.unlocksCharacterId)
            .filter((cid): cid is CharacterId => Boolean(cid)),
        ]),
      );

      const { profile: updatedProfile } = await saveRunRecordAndUpdateProfile({
        characterId: snap.characterId,
        dangerLevel: snap.dangerLevel,
        seed: snap.seed,
        waveReached: snap.wave,
        wavesCleared: snap.telemetry.wavesCleared,
        victory,
        isEndless: snap.isEndless,
        score: snap.telemetry.score,
        kills: snap.telemetry.enemiesKilled,
        elitesKilled: snap.telemetry.elitesKilled,
        bossesKilled: snap.telemetry.bossesKilled,
        damageDealt: snap.telemetry.damageDealt,
        damageTaken: snap.telemetry.damageTaken,
        elapsedSec: snap.telemetry.elapsedSec,
        peakDps: snap.telemetry.peakDps,
        cursedItemsBought: snap.telemetry.cursedItemsBought,
        finalWeaponIds,
        finalItemCount,
        unlockedAchievementIds: mergedAchievements,
        unlockedCharacterIds: mergedCharacters,
        preferredLocale: settings.locale,
      });

      await submitLeaderboardEntry({
        characterId: snap.characterId,
        dangerLevel: snap.dangerLevel,
        waveReached: snap.wave,
        victory,
        isEndless: snap.isEndless,
        score: snap.telemetry.score,
        kills: snap.telemetry.enemiesKilled,
        elapsedSec: snap.telemetry.elapsedSec,
        finalWeaponIds,
      });

      setProfile(updatedProfile);
      setSubmittedRun(true);
    } catch (err) {
      console.error(err);
      setSubmitError(t.ui.errorRetry);
    } finally {
      setSubmittingRun(false);
    }
  }, [
    authUser,
    profile,
    settings.locale,
    submittedRun,
    submittingRun,
    t.ui.errorRetry,
    unlockedCharacterIds,
  ]);

  const getShopPreviewDeltas = useCallback((slotIndex: number): StatDeltaPreview[] => {
    const sim = simRef.current;
    if (!sim) return [];
    return sim.getShopPreviewDeltas(slotIndex);
  }, []);

  const toggleLocale = () => {
    const next: Locale = settings.locale === 'zh' ? 'en' : 'zh';
    updateSettings({ locale: next });
  };

  const toggleMute = () => updateSettings({ isMuted: !settings.isMuted });
  const toggleAimMode = () =>
    updateSettings({ aimMode: settings.aimMode === 'auto' ? 'manual' : 'auto' });

  const isArenaVisible =
    hud.phase === 'COMBAT' ||
    hud.phase === 'PAUSED' ||
    hud.phase === 'CRATE_OPEN' ||
    hud.phase === 'LEVEL_UP';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#131117]">
      {/* Live Canvas Host */}
      <div
        ref={canvasHostRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-200 ${
          isArenaVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Title Screen (No login wall!) */}
      {hud.phase === 'TITLE' && (
        <TitleScreen
          t={t}
          locale={settings.locale}
          user={authUser}
          profile={profile}
          cloudAvailable={isFirebaseConfigured}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          enableAnimatedBg={settings.enableCutscenes}
          authMessage={authMessage}
          standaloneAuthUrl={standaloneAuthUrl}
          onPlay={() => {
            audioRef.current?.unlock();
            simRef.current?.setPhase('SETUP');
            syncHudNow();
          }}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenSettings={() => setShowSettings(true)}
          onToggleLocale={toggleLocale}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Character / Weapon / Danger Setup */}
      {hud.phase === 'SETUP' && (
        <RunSetupModal
          t={t}
          locale={settings.locale}
          unlockedCharacterIds={unlockedCharacterIds}
          highestDangerUnlocked={highestDangerUnlocked}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          onStartRun={handleStartRun}
          onClose={() => {
            simRef.current?.setPhase('TITLE');
            syncHudNow();
          }}
        />
      )}

      {/* Active Combat HUD & Touch Controls */}
      {hud.phase === 'COMBAT' && (
        <>
          <CombatHud
            t={t}
            locale={settings.locale}
            hud={hud}
            showFps={settings.showFps}
            fps={fps}
            entityCount={entityCount}
            onPause={() => {
              simRef.current?.setPhase('PAUSED');
              syncHudNow();
            }}
            onToggleMute={toggleMute}
            onToggleAimMode={toggleAimMode}
          />
          <TouchControls
            visible={settings.showTouchControls}
            aimMode={settings.aimMode}
            hint={t.ui.touchMoveHint}
            onMoveChange={(x, y) => inputRef.current?.setTouchMove(x, y)}
            onAimChange={(x, y) => inputRef.current?.setTouchAim(x, y)}
          />
        </>
      )}

      {/* Post-Wave Crate Opening & Level-Up */}
      {(hud.phase === 'CRATE_OPEN' || hud.phase === 'LEVEL_UP') && (
        <PostWaveModals
          t={t}
          locale={settings.locale}
          hud={hud}
          onTakeCrate={() => {
            simRef.current?.takeCrate();
            syncHudNow();
          }}
          onRecycleCrate={() => {
            simRef.current?.recycleCrate();
            syncHudNow();
          }}
          onPickLevelUp={(idx) => {
            simRef.current?.pickLevelUp(idx);
            syncHudNow();
          }}
          onRerollLevelUp={() => {
            simRef.current?.rerollLevelUp();
            syncHudNow();
          }}
        />
      )}

      {/* Shop Screen */}
      {hud.phase === 'SHOP' && (
        <ShopScreen
          t={t}
          locale={settings.locale}
          hud={hud}
          getPreviewDeltas={getShopPreviewDeltas}
          onBuySlot={(idx) => {
            audioRef.current?.unlock();
            simRef.current?.buyShopSlot(idx);
            syncHudNow();
          }}
          onToggleLockSlot={(idx) => {
            audioRef.current?.unlock();
            simRef.current?.toggleLockShopSlot(idx);
            syncHudNow();
          }}
          onReroll={() => {
            audioRef.current?.unlock();
            simRef.current?.rerollShop();
            syncHudNow();
          }}
          onCombineWeapon={(idx) => {
            audioRef.current?.unlock();
            simRef.current?.combineWeapon(idx);
            syncHudNow();
          }}
          onRecycleWeapon={(idx) => {
            audioRef.current?.unlock();
            simRef.current?.recycleWeapon(idx);
            syncHudNow();
          }}
          onNextWave={() => {
            audioRef.current?.unlock();
            const sim = simRef.current;
            if (!sim) return;
            sim.startNextWave();
            if (
              sim.getState().wave === 20 &&
              settings.enableCutscenes &&
              !bossCutscenePlayedRunRef.current
            ) {
              bossCutscenePlayedRunRef.current = true;
              bossCutsceneActiveRef.current = true;
              setShowBossCutscene(true);
            }
            syncHudNow();
          }}
        />
      )}

      {/* Pause Overlay */}
      {hud.phase === 'PAUSED' && (
        <PauseModal
          t={t}
          wave={hud.wave}
          isEndless={hud.isEndless}
          aimMode={settings.aimMode}
          isMuted={settings.isMuted}
          onResume={() => {
            simRef.current?.setPhase('COMBAT');
            syncHudNow();
          }}
          onOpenSettings={() => setShowSettings(true)}
          onToggleAimMode={toggleAimMode}
          onToggleMute={toggleMute}
          onRestart={handleRetryRun}
          onQuitToTitle={() => {
            simRef.current?.setPhase('TITLE');
            syncHudNow();
          }}
        />
      )}

      {/* Victory / Defeat Summary */}
      {(hud.phase === 'VICTORY' || hud.phase === 'DEFEAT') && (
        <RunSummaryModal
          t={t}
          locale={settings.locale}
          hud={hud}
          cloudAvailable={isFirebaseConfigured}
          isSignedIn={Boolean(authUser)}
          submitted={submittedRun}
          submitting={submittingRun}
          enableAnimatedBg={settings.enableCutscenes}
          submitError={submitError}
          standaloneAuthUrl={standaloneAuthUrl}
          onEnterEndless={() => {
            simRef.current?.enterEndlessMode();
            syncHudNow();
          }}
          onSubmitToCloud={() => void handleSubmitRunToCloud()}
          onRetry={handleRetryRun}
          onReturnTitle={() => {
            simRef.current?.setPhase('TITLE');
            syncHudNow();
          }}
        />
      )}

      {/* Global Overlays */}
      {showLeaderboard && (
        <LeaderboardModal
          t={t}
          locale={settings.locale}
          user={authUser}
          runRecords={runRecords}
          cloudAvailable={isFirebaseConfigured}
          onSignIn={() => void handleSignIn()}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          t={t}
          locale={settings.locale}
          unlockedIds={unlockedAchievementIds}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          t={t}
          settings={settings}
          onChange={updateSettings}
          onClose={() => setShowSettings(false)}
          onPreviewBossCutscene={() => {
            setShowSettings(false);
            bossCutsceneActiveRef.current = true;
            setShowBossCutscene(true);
          }}
        />
      )}

      {showBossCutscene && (
        <BossIntroCutscene
          locale={settings.locale}
          isMuted={settings.isMuted}
          volume={settings.masterVolume * settings.sfxVolume}
          onComplete={() => {
            bossCutsceneActiveRef.current = false;
            setShowBossCutscene(false);
            audioRef.current?.unlock();
          }}
        />
      )}
    </div>
  );
}
