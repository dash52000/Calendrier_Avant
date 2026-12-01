import confetti from 'canvas-confetti';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AdventTreeStage} from './components/AdventTreeStage';
import {OfflineIndicator} from './components/OfflineIndicator';
import {ProfileSelector} from './components/ProfileSelector';
import {SettingsModal} from './components/SettingsModal';
import {SurpriseModal} from './components/SurpriseModal';
import {TopBar} from './components/TopBar';
import {triggerHaptic} from './utils/haptics';
import {
  GOOGLE_API_KEY,
  isDriveConfigured,
  ROOT_FOLDER_ID,
  STORAGE_KEYS,
} from './config/adventConfig';
import {getDemoProfiles} from './data/demoData';
import {
  fetchDriveProfileContents,
  fetchDriveProfiles,
} from './services/driveService';
import {
  refreshProfilesProgressFromServer,
  subscribeProfilesProgress,
  syncCompleteMiniGame,
  syncNote,
  syncOpenDay,
  syncReaction,
  syncRedeemVoucher,
  syncResetCalendar,
  syncResetProfile,
  syncSaveCustomGame,
  syncBatchSaveCustomGames,
} from './services/progressSyncService';
import {
  AdventProfile,
  AppSettings,
  DataSourceMode,
  DayMiniGame,
  ProfileProgress,
  ReactionId,
} from './types/advent';
import {
  playFestiveChime,
  playLockedFrostTap,
  playVoucherValidated,
  startFireplaceCrackle,
  startMusicBoxLoop,
  stopFireplaceCrackle,
  stopMusicBoxLoop,
} from './utils/audio';
import {
  formatLockedMessage,
  getDayState,
  getEffectiveDecemberDay,
} from './utils/dateLogic';

const CURRENT_CONFIG_SIGNATURE = `${GOOGLE_API_KEY}::${ROOT_FOLDER_ID}`;

const DEFAULT_SETTINGS: AppSettings = {
  activeProfileId: null,
  soundEnabled: true,
  musicBoxEnabled: false,
  nightDimmerEnabled: false,
  previewUnlocked: false,
  simulatedDay: null,
  customApiKey: '',
  customRootFolderId: '',
  configSignature: CURRENT_CONFIG_SIGNATURE,
  forceDemo: false,
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const configChanged = parsed.configSignature !== CURRENT_CONFIG_SIGNATURE;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      customApiKey: configChanged ? '' : (parsed.customApiKey ?? ''),
      customRootFolderId: configChanged ? '' : (parsed.customRootFolderId ?? ''),
      forceDemo: configChanged ? false : Boolean(parsed.forceDemo),
      configSignature: CURRENT_CONFIG_SIGNATURE,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialProgress(): Record<string, ProfileProgress> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ProfileProgress>;
  } catch {
    return {};
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [progressMap, setProgressMap] =
    useState<Record<string, ProfileProgress>>(loadInitialProgress);

  const [profiles, setProfiles] = useState<AdventProfile[]>([]);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('demo');
  const [loadingProfiles, setLoadingProfiles] = useState<boolean>(true);
  const [loadingProfileContent, setLoadingProfileContent] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [viewingHome, setViewingHome] = useState<boolean>(true);

  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [shakingDay, setShakingDay] = useState<number | null>(null);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const shakeTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  // Persistance settings
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore storage quota issues
    }
  }, [settings]);

  // Persistance progression
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.PROGRESS,
        JSON.stringify(progressMap)
      );
    } catch {
      // ignore storage quota issues
    }
  }, [progressMap]);

  const effectiveApiKey = settings.forceDemo
    ? ''
    : settings.customApiKey || GOOGLE_API_KEY;
  const effectiveFolderId = settings.forceDemo
    ? ''
    : settings.customRootFolderId || ROOT_FOLDER_ID;

  const loadProfiles = useCallback(
    async (apiKey: string, folderId: string) => {
      setDriveError(null);
      if (isDriveConfigured(apiKey, folderId)) {
        setLoadingProfiles(true);
        try {
          const driveProfiles = await fetchDriveProfiles(apiKey, folderId);
          setProfiles(driveProfiles);
          setSourceMode('drive');
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : 'Erreur de connexion à Google Drive';
          setDriveError(message);
          setProfiles(getDemoProfiles());
          setSourceMode('demo');
        } finally {
          setLoadingProfiles(false);
        }
      } else {
        setProfiles(getDemoProfiles());
        setSourceMode('demo');
        setLoadingProfiles(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadProfiles(effectiveApiKey, effectiveFolderId);
  }, [effectiveApiKey, effectiveFolderId, loadProfiles]);

  const activeCalendarId =
    sourceMode === 'drive' && effectiveFolderId ? effectiveFolderId : 'demo';

  const profileIdsKey = useMemo(
    () => profiles.map((p) => p.id).join('|'),
    [profiles]
  );

  // Synchronisation temps réel Firestore partagée entre tous les appareils
  useEffect(() => {
    const ids = profileIdsKey ? profileIdsKey.split('|') : [];
    if (ids.length === 0) return;
    const unsubscribe = subscribeProfilesProgress(
      activeCalendarId,
      ids,
      (remoteMap) => {
        setProgressMap(remoteMap);
      }
    );
    return () => {
      unsubscribe();
    };
  }, [activeCalendarId, profileIdsKey]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === settings.activeProfileId) ?? null,
    [profiles, settings.activeProfileId]
  );

  // Charge automatiquement les fichiers d'un profil Drive dès qu'il devient actif
  useEffect(() => {
    if (
      !activeProfile ||
      activeProfile.loaded ||
      sourceMode !== 'drive' ||
      viewingHome
    ) {
      return;
    }

    let cancelled = false;
    setLoadingProfileContent(true);

    fetchDriveProfileContents(effectiveApiKey, activeProfile)
      .then((hydrated) => {
        if (cancelled) return;
        setProfiles((prev) =>
          prev.map((p) => (p.id === hydrated.id ? hydrated : p))
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setDriveError(
          err instanceof Error
            ? err.message
            : 'Erreur lors de la lecture du dossier du profil'
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingProfileContent(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeProfile, sourceMode, viewingHome, effectiveApiKey]);

  const effectiveDecemberDay = getEffectiveDecemberDay(
    settings.previewUnlocked,
    settings.simulatedDay
  );

  const activeProgress: ProfileProgress = useMemo(() => {
    if (!activeProfile) return {openedDays: [], redeemedVouchers: {}};
    return (
      progressMap[activeProfile.id] ?? {openedDays: [], redeemedVouchers: {}}
    );
  }, [activeProfile, progressMap]);

  const handleSelectProfile = (profileId: string) => {
    triggerHaptic('light');
    setSettings((prev) => ({...prev, activeProfileId: profileId}));
    setViewingHome(false);
    setSelectedDay(null);
    setLockedNotice(null);
  };

  const handleChangeProfile = () => {
    triggerHaptic('light');
    setViewingHome(true);
    setSelectedDay(null);
    setLockedNotice(null);
  };

  const handleToggleSound = () => {
    setSettings((prev) => ({...prev, soundEnabled: !prev.soundEnabled}));
  };

  const handleToggleMusicBox = () => {
    setSettings((prev) => {
      const nextMusic = !prev.musicBoxEnabled;
      return {
        ...prev,
        musicBoxEnabled: nextMusic,
        soundEnabled: nextMusic ? true : prev.soundEnabled,
      };
    });
  };

  const triggerFestiveConfetti = (day: number) => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    if (day === 24) {
      // Grand final du 24 décembre : double salve étoilée dorée
      void confetti({
        particleCount: 110,
        spread: 95,
        origin: {y: 0.55},
        shapes: ['star', 'circle'],
        colors: ['#FFE8B8', '#E5A95C', '#F6D28B', '#D97736', '#BAE6FD'],
        disableForReducedMotion: true,
      });
      window.setTimeout(() => {
        void confetti({
          particleCount: 70,
          angle: 60,
          spread: 60,
          origin: {x: 0.1, y: 0.7},
          shapes: ['star'],
          colors: ['#FFE8B8', '#F6D28B', '#E5A95C'],
          disableForReducedMotion: true,
        });
        void confetti({
          particleCount: 70,
          angle: 120,
          spread: 60,
          origin: {x: 0.9, y: 0.7},
          shapes: ['star'],
          colors: ['#FFE8B8', '#F6D28B', '#E5A95C'],
          disableForReducedMotion: true,
        });
      }, 280);
      return;
    }

    void confetti({
      particleCount: 75,
      spread: 68,
      origin: {y: 0.62},
      colors: ['#E5A95C', '#F6D28B', '#D97736', '#BAE6FD', '#2E664E'],
      disableForReducedMotion: true,
    });
  };

  const handleOrnamentClick = (day: number) => {
    if (!activeProfile) return;
    const state = getDayState(
      day,
      effectiveDecemberDay,
      activeProgress.openedDays
    );

    if (state === 'locked') {
      triggerHaptic('error');
      playLockedFrostTap(settings.soundEnabled);
      setShakingDay(day);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShakingDay(null), 460);

      const message = formatLockedMessage(
        day,
        settings.previewUnlocked,
        settings.simulatedDay
      );
      setLockedNotice(message);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = window.setTimeout(
        () => setLockedNotice(null),
        3600
      );
      return;
    }

    if (state === 'available') {
      triggerHaptic('success');
      setProgressMap((prev) => {
        const current = prev[activeProfile.id] ?? {
          openedDays: [],
          redeemedVouchers: {},
        };
        if (current.openedDays.includes(day)) return prev;
        return {
          ...prev,
          [activeProfile.id]: {
            ...current,
            openedDays: [...current.openedDays, day],
          },
        };
      });
      void syncOpenDay(activeCalendarId, activeProfile.id, day);
      triggerFestiveConfetti(day);
      playFestiveChime(settings.soundEnabled);
    } else {
      triggerHaptic('light');
    }

    setSelectedDay(day);
  };

  const handleRedeemVoucher = (day: number) => {
    if (!activeProfile) return;
    triggerHaptic('success');
    playVoucherValidated(settings.soundEnabled);
    const redeemedAt = new Date().toISOString();
    setProgressMap((prev) => {
      const current = prev[activeProfile.id] ?? {
        openedDays: [],
        redeemedVouchers: {},
      };
      return {
        ...prev,
        [activeProfile.id]: {
          ...current,
          redeemedVouchers: {
            ...current.redeemedVouchers,
            [day]: redeemedAt,
          },
        },
      };
    });
    void syncRedeemVoucher(activeCalendarId, activeProfile.id, day, redeemedAt);
  };

  const handleCompleteMiniGame = (day: number) => {
    if (!activeProfile) return;
    triggerFestiveConfetti(day);
    playVoucherValidated(settings.soundEnabled);
    const completedAt = new Date().toISOString();
    setProgressMap((prev) => {
      const current = prev[activeProfile.id] ?? {
        openedDays: [],
        redeemedVouchers: {},
      };
      return {
        ...prev,
        [activeProfile.id]: {
          ...current,
          completedGames: {
            ...(current.completedGames ?? {}),
            [day]: completedAt,
          },
        },
      };
    });
    void syncCompleteMiniGame(activeCalendarId, activeProfile.id, day, completedAt);
  };

  const handleSelectReaction = (day: number, reaction: ReactionId | null) => {
    if (!activeProfile) return;
    triggerHaptic('light');
    setProgressMap((prev) => {
      const current = prev[activeProfile.id] ?? {
        openedDays: [],
        redeemedVouchers: {},
      };
      const nextReactions = {...(current.reactions ?? {})};
      if (reaction === null) {
        delete nextReactions[day];
      } else {
        nextReactions[day] = reaction;
      }
      return {
        ...prev,
        [activeProfile.id]: {
          ...current,
          reactions: nextReactions,
        },
      };
    });
    void syncReaction(activeCalendarId, activeProfile.id, day, reaction);
  };

  const handleSaveNote = (day: number, noteText: string) => {
    if (!activeProfile) return;
    setProgressMap((prev) => {
      const current = prev[activeProfile.id] ?? {
        openedDays: [],
        redeemedVouchers: {},
      };
      const nextNotes = {...(current.notes ?? {})};
      if (!noteText) {
        delete nextNotes[day];
      } else {
        nextNotes[day] = noteText;
      }
      return {
        ...prev,
        [activeProfile.id]: {
          ...current,
          notes: nextNotes,
        },
      };
    });
    void syncNote(activeCalendarId, activeProfile.id, day, noteText);
  };

  const handleConnectDrive = async (
    apiKey: string,
    folderId: string
  ): Promise<{ok: boolean; message: string}> => {
    if (!isDriveConfigured(apiKey, folderId)) {
      return {
        ok: false,
        message: 'Veuillez renseigner une clé API et un identifiant de dossier valides.',
      };
    }

    try {
      const driveProfiles = await fetchDriveProfiles(apiKey, folderId);
      setSettings((prev) => ({
        ...prev,
        customApiKey: apiKey === GOOGLE_API_KEY ? '' : apiKey,
        customRootFolderId: folderId === ROOT_FOLDER_ID ? '' : folderId,
        configSignature: CURRENT_CONFIG_SIGNATURE,
        forceDemo: false,
        activeProfileId: null,
      }));
      setProfiles(driveProfiles);
      setSourceMode('drive');
      setDriveError(null);
      setViewingHome(true);
      return {
        ok: true,
        message: `Connexion réussie : ${driveProfiles.length} ${
          driveProfiles.length > 1 ? 'profils détectés' : 'profil détecté'
        }.`,
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Impossible de se connecter à Google Drive.',
      };
    }
  };

  const handleUseDemo = () => {
    setSettings((prev) => ({
      ...prev,
      customApiKey: '',
      customRootFolderId: '',
      forceDemo: true,
      activeProfileId: null,
    }));
    setProfiles(getDemoProfiles());
    setSourceMode('demo');
    setDriveError(null);
    setViewingHome(true);
  };

  const handleResetProfileProgress = (profileId: string) => {
    setProgressMap((prev) => {
      const next = {...prev};
      delete next[profileId];
      return next;
    });
    if (activeProfile?.id === profileId) {
      setSelectedDay(null);
    }
    void syncResetProfile(activeCalendarId, profileId);
  };

  const handleResetProgress = () => {
    setProgressMap({});
    setSelectedDay(null);
    void syncResetCalendar(
      activeCalendarId,
      profiles.map((p) => p.id)
    );
  };

  const handleSaveGameToSite = async (
    profileId: string,
    day: number,
    miniGame: DayMiniGame | null
  ) => {
    setProgressMap((prev) => {
      const current = prev[profileId] ?? {
        openedDays: [],
        redeemedVouchers: {},
      };
      const nextCustomGames = {...(current.customGames ?? {})};
      if (!miniGame) {
        delete nextCustomGames[day];
      } else {
        nextCustomGames[day] = miniGame;
      }
      return {
        ...prev,
        [profileId]: {
          ...current,
          customGames: nextCustomGames,
        },
      };
    });
    await syncSaveCustomGame(activeCalendarId, profileId, day, miniGame);
  };

  const handleBatchSaveGamesToSite = async (
    profileId: string,
    updates: Record<number, DayMiniGame | null>
  ) => {
    setProgressMap((prev) => {
      const current = prev[profileId] ?? {
        openedDays: [],
        redeemedVouchers: {},
      };
      const nextCustomGames = {...(current.customGames ?? {})};
      for (const [dayStr, game] of Object.entries(updates)) {
        const day = Number(dayStr);
        if (!game) {
          delete nextCustomGames[day];
        } else {
          nextCustomGames[day] = game;
        }
      }
      return {
        ...prev,
        [profileId]: {
          ...current,
          customGames: nextCustomGames,
        },
      };
    });
    await syncBatchSaveCustomGames(activeCalendarId, profileId, updates);
  };

  const handleRefreshDriveProfile = async (profileId: string) => {
    if (sourceMode !== 'drive' || !effectiveApiKey) return;
    const target = profiles.find((p) => p.id === profileId);
    if (!target) return;
    try {
      const hydrated = await fetchDriveProfileContents(effectiveApiKey, target);
      setProfiles((prev) =>
        prev.map((p) => (p.id === hydrated.id ? hydrated : p))
      );
    } catch {
      // ignore individual refresh error
    }
  };

  const currentSurprise = useMemo(() => {
    if (!activeProfile || selectedDay === null) return null;
    const base = activeProfile.days[selectedDay] ?? {
      day: selectedDay,
      hasContent: false,
    };
    const siteGame = activeProgress.customGames?.[selectedDay];
    if (!siteGame) return base;
    return {
      ...base,
      miniGame: siteGame,
      hasContent: true,
    };
  }, [activeProfile, selectedDay, activeProgress.customGames]);

  const showTreeView = Boolean(activeProfile && !viewingHome);

  const handleRefreshSync = async () => {
    if (refreshing) return;
    triggerHaptic('light');
    setRefreshing(true);

    let nextCalendarId = activeCalendarId;
    let nextProfileIds = profiles.map((p) => p.id);

    try {
      if (isDriveConfigured(effectiveApiKey, effectiveFolderId)) {
        try {
          const driveProfiles = await fetchDriveProfiles(
            effectiveApiKey,
            effectiveFolderId
          );
          let updatedProfiles = driveProfiles;

          if (showTreeView && activeProfile) {
            const currentDriveProfile = driveProfiles.find(
              (p) => p.id === activeProfile.id
            );
            if (currentDriveProfile) {
              const hydrated = await fetchDriveProfileContents(
                effectiveApiKey,
                currentDriveProfile
              );
              updatedProfiles = driveProfiles.map((p) =>
                p.id === hydrated.id ? hydrated : p
              );
            }
          }

          setProfiles(updatedProfiles);
          setSourceMode('drive');
          setDriveError(null);
          nextCalendarId = effectiveFolderId;
          nextProfileIds = updatedProfiles.map((p) => p.id);
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : 'Erreur de connexion à Google Drive';
          setDriveError(message);
        }
      }

      if (nextProfileIds.length > 0) {
        const remoteMap = await refreshProfilesProgressFromServer(
          nextCalendarId,
          nextProfileIds
        );
        setProgressMap(remoteMap);
      }
      triggerHaptic('success');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (showTreeView && settings.soundEnabled) {
      startFireplaceCrackle();
    } else {
      stopFireplaceCrackle();
    }
    return () => {
      stopFireplaceCrackle();
    };
  }, [showTreeView, settings.soundEnabled]);

  useEffect(() => {
    if (showTreeView && settings.soundEnabled && settings.musicBoxEnabled) {
      startMusicBoxLoop();
    } else {
      stopMusicBoxLoop();
    }
    return () => {
      stopMusicBoxLoop();
    };
  }, [showTreeView, settings.soundEnabled, settings.musicBoxEnabled]);

  return (
    <div className="min-h-dvh text-[#F2F6F4]">
      {!showTreeView && (
        <TopBar
          hasActiveProfile={false}
          onChangeProfile={handleChangeProfile}
          soundEnabled={settings.soundEnabled}
          onToggleSound={handleToggleSound}
          musicBoxEnabled={settings.musicBoxEnabled}
          onToggleMusicBox={handleToggleMusicBox}
          onRefresh={() => void handleRefreshSync()}
          refreshing={refreshing}
          onOpenSettings={() => setSettingsOpen(true)}
          previewUnlocked={settings.previewUnlocked}
        />
      )}

      <main>
        <AnimatePresence mode="wait">
          {showTreeView && activeProfile ? (
            <motion.div
              key={`tree-${activeProfile.id}`}
              initial={{opacity: 0, scale: 0.985}}
              animate={{opacity: 1, scale: 1}}
              exit={{opacity: 0, scale: 0.985}}
              transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            >
              <AdventTreeStage
                profile={activeProfile}
                progress={activeProgress}
                effectiveDecemberDay={effectiveDecemberDay}
                previewUnlocked={settings.previewUnlocked}
                simulatedDay={settings.simulatedDay}
                soundEnabled={settings.soundEnabled}
                onToggleSound={handleToggleSound}
                musicBoxEnabled={settings.musicBoxEnabled}
                onToggleMusicBox={handleToggleMusicBox}
                nightDimmerEnabled={settings.nightDimmerEnabled}
                onToggleNightDimmer={() =>
                  setSettings((prev) => ({
                    ...prev,
                    nightDimmerEnabled: !prev.nightDimmerEnabled,
                  }))
                }
                shakingDay={shakingDay}
                lockedNotice={lockedNotice}
                loadingContent={loadingProfileContent}
                onOrnamentClick={handleOrnamentClick}
                onChangeProfile={handleChangeProfile}
                onRefresh={() => void handleRefreshSync()}
                refreshing={refreshing}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="home-selector"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.18}}
            >
              <ProfileSelector
                profiles={profiles}
                progressMap={progressMap}
                lastProfileId={settings.activeProfileId}
                sourceMode={sourceMode}
                previewUnlocked={settings.previewUnlocked}
                effectiveDecemberDay={effectiveDecemberDay}
                loading={loadingProfiles}
                error={driveError}
                onSelectProfile={handleSelectProfile}
                onOpenSettings={() => setSettingsOpen(true)}
                onRetryDrive={() => void loadProfiles(effectiveApiKey, effectiveFolderId)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <SurpriseModal
        isOpen={selectedDay !== null && Boolean(activeProfile)}
        calendarId={activeCalendarId}
        profileId={activeProfile?.id ?? ''}
        profileName={activeProfile?.name ?? ''}
        surprise={currentSurprise}
        redeemedAt={
          selectedDay !== null
            ? activeProgress.redeemedVouchers[selectedDay]
            : undefined
        }
        gameCompletedAt={
          selectedDay !== null
            ? activeProgress.completedGames?.[selectedDay]
            : undefined
        }
        reaction={
          selectedDay !== null ? activeProgress.reactions?.[selectedDay] : undefined
        }
        note={selectedDay !== null ? activeProgress.notes?.[selectedDay] : undefined}
        onClose={() => setSelectedDay(null)}
        onRedeemVoucher={handleRedeemVoucher}
        onCompleteGame={handleCompleteMiniGame}
        onSelectReaction={handleSelectReaction}
        onSaveNote={handleSaveNote}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        profiles={profiles}
        progressMap={progressMap}
        sourceMode={sourceMode}
        onClose={() => setSettingsOpen(false)}
        onUnlockSession={() =>
          setSettings((prev) => ({...prev, previewUnlocked: true}))
        }
        onUpdateSettings={(partial) =>
          setSettings((prev) => ({...prev, ...partial}))
        }
        onConnectDrive={handleConnectDrive}
        onUseDemo={handleUseDemo}
        onSaveGameToSite={handleSaveGameToSite}
        onBatchSaveGamesToSite={handleBatchSaveGamesToSite}
        onRefreshDriveProfile={handleRefreshDriveProfile}
        onResetProfileProgress={handleResetProfileProgress}
        onResetProgress={handleResetProgress}
      />

      <OfflineIndicator />
    </div>
  );
}
