import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  Gamepad2,
  Gift,
  Heart,
  Lock,
  Moon,
  Music,
  RefreshCw,
  Settings,
  Sparkles,
  Star,
  Sun,
  Ticket,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import React, {useState} from 'react';
import {getOrnamentLayout} from '../data/ornamentLayout';
import {AdventProfile, ProfileProgress} from '../types/advent';
import {getChristmasCountdownText, getDayState} from '../utils/dateLogic';
import {HeicAwareImage} from './HeicAwareImage';
import {OrnamentButton} from './OrnamentButton';
import {PWAInstallButton} from './PWAInstallButton';
import {SnowCanvas} from './SnowCanvas';
import {TreeGiftsPile} from './TreeGiftsPile';
import {TreeSvgFallback} from './TreeSvgFallback';

interface AdventTreeStageProps {
  profile: AdventProfile;
  progress: ProfileProgress;
  effectiveDecemberDay: number;
  previewUnlocked: boolean;
  simulatedDay: number | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicBoxEnabled: boolean;
  onToggleMusicBox: () => void;
  nightDimmerEnabled: boolean;
  onToggleNightDimmer: () => void;
  shakingDay: number | null;
  lockedNotice: string | null;
  loadingContent: boolean;
  onOrnamentClick: (day: number) => void;
  onChangeProfile: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  onOpenSettings: () => void;
}

const FINALE_STARS = [
  {x: '50%', y: '14%', delay: '0s'},
  {x: '36%', y: '28%', delay: '0.5s'},
  {x: '64%', y: '29%', delay: '1.1s'},
  {x: '28%', y: '44%', delay: '0.3s'},
  {x: '72%', y: '46%', delay: '1.4s'},
  {x: '46%', y: '56%', delay: '0.8s'},
  {x: '24%', y: '67%', delay: '1.7s'},
  {x: '74%', y: '68%', delay: '0.2s'},
];

const REACTION_LABELS: Record<string, string> = {
  heart: 'Coup de cœur',
  magic: 'Magique',
  joy: 'Joyeux',
  star: 'Inoubliable',
};

export const AdventTreeStage: React.FC<AdventTreeStageProps> = ({
  profile,
  progress,
  effectiveDecemberDay,
  previewUnlocked,
  simulatedDay,
  soundEnabled,
  onToggleSound,
  musicBoxEnabled,
  onToggleMusicBox,
  nightDimmerEnabled,
  onToggleNightDimmer,
  shakingDay,
  lockedNotice,
  loadingContent,
  onOrnamentClick,
  onChangeProfile,
  onRefresh,
  refreshing,
  onOpenSettings,
}) => {
  const [treeImgError, setTreeImgError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'gifts' | 'games' | 'album'>('gifts');
  const [albumIndex, setAlbumIndex] = useState(0);

  const openedCount = progress.openedDays.length;
  const isGrandFinale = progress.openedDays.includes(24);
  const musicActive = soundEnabled && musicBoxEnabled;
  const countdownText = getChristmasCountdownText(
    effectiveDecemberDay,
    previewUnlocked,
    simulatedDay
  );

  const ornamentLayout = getOrnamentLayout(
    profile.isCustomDriveTree,
    profile.treeFallbackIndex
  );

  const sortedOpened = [...progress.openedDays].sort((a, b) => a - b);

  const hearthPositions = [
    {left: '0%', top: '42%', emberX: '6%', emberY: '56%'},
    {left: '0%', top: '45%', emberX: '5%', emberY: '58%'},
    {left: '0%', top: '42%', emberX: '6%', emberY: '55%'},
  ];
  const hearth =
    hearthPositions[profile.treeFallbackIndex % hearthPositions.length];

  const windowZones = [
    // Variant 0 : fenêtre enneigée à droite
    {left: '80%', top: '26%', width: '20%', height: '28%', density: 20},
    // Variant 1 : fenêtre enneigée à droite
    {left: '66%', top: '24%', width: '34%', height: '30%', density: 26},
    // Variant 2 : fenêtre givrée à droite
    {left: '65%', top: '20%', width: '35%', height: '32%', density: 22},
  ];
  const snowWindow =
    windowZones[profile.treeFallbackIndex % windowZones.length];

  const safeAlbumIdx =
    sortedOpened.length > 0 ? Math.min(albumIndex, sortedOpened.length - 1) : 0;
  const albumDay = sortedOpened[safeAlbumIdx];
  const albumSurprise = albumDay ? profile.days[albumDay] : null;

  return (
    <section className="relative flex h-dvh w-full flex-col items-center overflow-hidden bg-[#090705] pb-[env(safe-area-inset-bottom)]">
      {/* Halo tamisé d'ambiance autour du cadre sur écrans larges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_75%_at_50%_50%,rgba(217,119,54,0.16),rgba(16,36,28,0.22)_55%,#07120E_100%)]"
      />

      {/* HUD supérieur dégagé de l'encoche / barre d'état téléphone */}
      <div className="relative z-20 flex w-full max-w-[520px] shrink-0 items-center justify-between gap-2 px-3 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2">
        <button
          type="button"
          onClick={onChangeProfile}
          className="flex min-w-0 items-center gap-2 rounded-2xl border border-white/12 bg-[#091510]/85 py-1.5 pr-3 pl-1.5 text-left backdrop-blur-md transition-transform active:scale-95 hover:bg-[#10241C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C]"
          aria-label="Changer de profil"
          title="Changer de profil"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/8 text-[#E5A95C]">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-sm sm:text-base font-semibold leading-tight text-white">
              {profile.name}
            </span>
            <span className="block truncate text-[10px] leading-tight text-[#F2E4D0]/90 tabular-nums">
              {openedCount}/24 ·{' '}
              <span className="text-[#F6D28B]">
                {isGrandFinale ? 'Étoile illuminée' : countdownText}
              </span>
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5 rounded-2xl border border-white/12 bg-[#091510]/85 p-1 backdrop-blur-md shadow-lg sm:gap-1">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#CBDAD3] transition-all active:scale-90 hover:bg-white/8 hover:text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] sm:h-9 sm:w-9"
            aria-label="Actualiser et synchroniser"
            title="Actualiser et synchroniser"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#E5A95C] ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onToggleMusicBox}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] sm:h-9 sm:w-9 ${
              musicActive
                ? 'bg-[#D97736]/30 text-[#F6D28B]'
                : 'text-[#8FA89C] hover:bg-white/8 hover:text-white'
            }`}
            aria-label={
              musicActive
                ? 'Arrêter la boîte à musique de Noël'
                : 'Jouer la boîte à musique de Noël'
            }
            title={musicActive ? 'Boîte à musique activée' : 'Boîte à musique'}
          >
            <Music className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#CBDAD3] transition-all active:scale-90 hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] sm:h-9 sm:w-9"
            aria-label={soundEnabled ? 'Couper les sons festifs' : 'Activer les sons festifs'}
            title={soundEnabled ? 'Sons activés' : 'Sons coupés'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#7D9489]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleNightDimmer}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] sm:h-9 sm:w-9 ${
              nightDimmerEnabled
                ? 'bg-[#D97736]/30 text-[#FFE8B8]'
                : 'text-[#CBDAD3] hover:bg-white/8 hover:text-white'
            }`}
            aria-label={
              nightDimmerEnabled
                ? 'Rétablir la luminosité du salon'
                : 'Tamiser davantage la lumière du salon'
            }
            title={nightDimmerEnabled ? 'Ambiance nuit activée' : 'Tamiser le salon'}
          >
            {nightDimmerEnabled ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-white/8 px-2 text-xs font-semibold text-[#F2F6F4] transition-all active:scale-90 hover:bg-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] sm:h-9"
            title="Voir les cadeaux et l'album souvenirs"
            aria-label="Cadeaux et album souvenirs"
          >
            <Gift className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
            <span className="tabular-nums">{openedCount}</span>
          </button>

          <PWAInstallButton compact />

          <button
            type="button"
            onClick={onOpenSettings}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] sm:h-9 sm:w-9 ${
              previewUnlocked || effectiveDecemberDay === 0
                ? 'bg-[#D97736]/25 text-[#F6D28B]'
                : 'text-[#9CB3A8] hover:bg-white/8 hover:text-white'
            }`}
            aria-label="Réglages et Mode Aperçu"
            title="Réglages et Mode Aperçu"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Zone du sapin occupant tout l'espace restant sans JAMAIS rogner ni passer sous les boutons */}
      <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center">
        <div
          style={{
            width: 'min(100vw, calc((100dvh - 4rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 9 / 16))',
            height: 'min(calc(100dvh - 4rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)), calc(100vw * 16 / 9))',
          }}
          className="relative overflow-hidden bg-[#120D0A] shadow-[0_0_90px_rgba(0,0,0,0.95)]"
        >
          {/* Illustration de secours SVG du salon chaleureux */}
          <TreeSvgFallback variant={profile.treeFallbackIndex} />

          {/* Image affichée EN ENTIER et centrée (object-contain object-center) */}
          {!treeImgError && (
            <HeicAwareImage
              src={profile.treeImageUrl}
              alt={`Sapin de Noël de ${profile.name} dans un salon chaleureux`}
              isHeic={profile.treeImageIsHeic}
              onError={() => setTreeImgError(true)}
              className="absolute inset-0 h-full w-full object-contain object-center"
            />
          )}

          {/* Flocons discrets derrière la fenêtre du salon (ou sur les bords pour arbre personnalisé) */}
          {profile.isCustomDriveTree ? (
            <SnowCanvas density={36} className="opacity-55" />
          ) : (
            <div
              aria-hidden="true"
              style={{
                left: snowWindow.left,
                top: snowWindow.top,
                width: snowWindow.width,
                height: snowWindow.height,
              }}
              className="pointer-events-none absolute overflow-hidden opacity-75"
            >
              <SnowCanvas density={snowWindow.density} />
            </div>
          )}

          {/* Variateur de lumière du soir (tamise la pièce tout en préservant l'éclat des cases) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-[#040302] transition-opacity duration-300 ${
              nightDimmerEnabled ? 'opacity-42' : 'opacity-0'
            }`}
          />

          {/* Lueur tamisée & crépitement visuel de la cheminée */}
          {!profile.isCustomDriveTree && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div
                style={{left: hearth.left, top: hearth.top}}
                className="animate-hearth-flicker absolute h-[22%] w-[24%] rounded-full bg-[radial-gradient(circle,rgba(255,165,68,0.48)_0%,rgba(217,119,54,0.18)_50%,transparent_75%)] blur-md"
              />
              <span
                className="animate-ember-rise absolute h-1 w-1 rounded-full bg-[#FFD27D]"
                style={{left: hearth.emberX, top: hearth.emberY, animationDelay: '0s'}}
              />
              <span
                className="animate-ember-rise absolute h-1.5 w-1.5 rounded-full bg-[#FF9E44]"
                style={{left: hearth.emberX, top: hearth.emberY, animationDelay: '1.1s'}}
              />
            </div>
          )}

          {/* Illumination spéciale du Grand Final lorsque la case 24 est ouverte */}
          {isGrandFinale && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(246,210,139,0.28),transparent_58%)]" />
              {FINALE_STARS.map((star, idx) => (
                <span
                  key={idx}
                  style={{left: star.x, top: star.y, animationDelay: star.delay}}
                  className="animate-pulse absolute text-[#FFE8B8] drop-shadow-[0_0_8px_rgba(246,210,139,0.95)]"
                >
                  <Star className="h-3 w-3 fill-current" />
                </span>
              ))}
            </div>
          )}

          {/* Chargement des fichiers Drive */}
          {loadingContent && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07120E]/75 backdrop-blur-sm">
              <Sparkles className="h-7 w-7 animate-pulse text-[#E5A95C]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#E2ECE7]">
                Préparation des surprises...
              </p>
            </div>
          )}

        {/* 24 cases discrètes sur le sapin */}
        <div className="absolute inset-0 z-10">
          {ornamentLayout.map((ornament) => {
            const state = getDayState(
              ornament.day,
              effectiveDecemberDay,
              progress.openedDays
            );
            const dayData = profile.days[ornament.day];
            const customGame = progress.customGames?.[ornament.day];
            const activeGame = customGame || dayData?.miniGame;
            return (
              <OrnamentButton
                key={ornament.day}
                ornament={ornament}
                state={state}
                isShaking={shakingDay === ornament.day}
                hasVoucher={Boolean(dayData?.voucherText)}
                hasGame={Boolean(activeGame)}
                gameType={activeGame?.type}
                onClick={() => onOrnamentClick(ornament.day)}
              />
            );
          })}
        </div>

        {/* Cadeaux accumulés au pied du sapin à chaque case ouverte */}
        <TreeGiftsPile
          openedDays={progress.openedDays}
          onGiftClick={onOrnamentClick}
        />

        {/* Message de patience si clic sur une case future */}
        {lockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-x-3 bottom-16 z-20 flex items-center gap-2 rounded-xl border border-[#BAE6FD]/30 bg-[#0A1A15]/92 px-3.5 py-2.5 text-xs font-medium text-[#E0F2FE] shadow-xl backdrop-blur-md"
          >
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#BAE6FD]" aria-hidden="true" />
            <span>{lockedNotice}</span>
          </div>
        )}
        </div>
      </div>

      {/* Feuille mobile / Tiroir latéral : Cadeaux ouverts & Album Souvenirs de décembre */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.2}}
            className="fixed inset-0 z-40 flex items-end justify-center bg-black/65 backdrop-blur-xs sm:items-stretch sm:justify-end"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.aside
              initial={{y: 48, opacity: 0}}
              animate={{y: 0, opacity: 1}}
              exit={{y: 40, opacity: 0}}
              transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[86dvh] w-full flex-col rounded-t-[28px] border-t border-white/12 bg-[#0E2019] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#F2F6F4] shadow-2xl sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l sm:p-6"
            >
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden"
              />
              <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#E5A95C]">
                  Salon de {profile.name} · {countdownText}
                </p>
                <h2 className="font-display text-xl font-semibold text-white">
                  Souvenirs de décembre ({openedCount} / 24)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#142B22] text-[#CBDAD3] hover:text-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Onglets Cadeaux / Mini-jeux / Album souvenirs */}
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#081510] p-1">
              <button
                type="button"
                onClick={() => setDrawerTab('gifts')}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-medium transition-colors ${
                  drawerTab === 'gifts'
                    ? 'bg-[#163025] text-[#F6D28B]'
                    : 'text-[#9CB3A8] hover:text-white'
                }`}
              >
                Cadeaux
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('games')}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors ${
                  drawerTab === 'games'
                    ? 'bg-[#163025] text-[#F6D28B]'
                    : 'text-[#9CB3A8] hover:text-white'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mini-jeux</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('album')}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-medium transition-colors ${
                  drawerTab === 'album'
                    ? 'bg-[#163025] text-[#F6D28B]'
                    : 'text-[#9CB3A8] hover:text-white'
                }`}
              >
                Album
              </button>
            </div>

            {isGrandFinale && (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#F6D28B]/35 bg-[#D97736]/15 px-3.5 py-2.5 text-xs text-[#F6D28B]">
                <Star className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                <span>Le grand final du 24 décembre illumine tout votre sapin !</span>
              </div>
            )}

            <div className="mt-5 flex-1 overflow-y-auto">
              {sortedOpened.length === 0 ? (
                <p className="text-sm text-[#9CB3A8]">
                  Aucun cadeau déposé pour l'instant. Touchez une pastille dorée sur le sapin pour
                  ouvrir la surprise du jour.
                </p>
              ) : drawerTab === 'gifts' ? (
                <div className="grid grid-cols-3 gap-2.5">
                  {sortedOpened.map((day, idx) => {
                    const hasVoucher = Boolean(profile.days[day]?.voucherText);
                    const redeemed = Boolean(progress.redeemedVouchers[day]);
                    const hasReactionOrNote = Boolean(
                      progress.reactions?.[day] || progress.notes?.[day]?.trim()
                    );
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          setAlbumIndex(idx);
                          setDrawerOpen(false);
                          onOrnamentClick(day);
                        }}
                        className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#142B22] px-2 py-2 text-xs font-medium text-[#E2ECE7] hover:border-[#E5A95C]/45 hover:bg-[#1A372C] tabular-nums"
                      >
                        <span>{day} déc.</span>
                        {hasReactionOrNote && (
                          <Heart
                            aria-hidden="true"
                            className="h-3 w-3 fill-[#E5A95C] text-[#E5A95C]"
                          />
                        )}
                        {hasVoucher && (
                          <Ticket
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 ${
                              redeemed ? 'text-[#6EE7B7]' : 'text-[#E5A95C]'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : drawerTab === 'games' ? (
                /* Vue détaillée des Mini-jeux pour ce profil */
                <div className="space-y-2">
                  <p className="text-xs text-[#9CB3A8]">
                    Défis et jeux interactifs de l'Avent configurés pour {profile.name} :
                  </p>
                  {Array.from({length: 24}, (_, i) => i + 1)
                    .map((day) => {
                      const dayData = profile.days[day];
                      const customGame = progress.customGames?.[day];
                      const activeGame = customGame || dayData?.miniGame;
                      const isCompleted = Boolean(progress.completedGames?.[day]);
                      const isOpened = progress.openedDays.includes(day);
                      return {day, activeGame, isCompleted, isOpened};
                    })
                    .filter((item) => Boolean(item.activeGame))
                    .length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-[#12271F] p-4 text-center">
                      <Gamepad2 className="mx-auto h-6 w-6 text-[#E5A95C]" />
                      <p className="mt-2 text-xs font-medium text-white">
                        Aucun mini-jeu configuré pour l'instant
                      </p>
                      <p className="mt-1 text-[11px] text-[#9CB3A8]">
                        Vous pouvez en ajouter en un clic depuis les Réglages (PIN 1225).
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onOpenSettings();
                        }}
                        className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#D97736] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c5672a]"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        <span>Ouvrir l'éditeur de jeux</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {Array.from({length: 24}, (_, i) => i + 1)
                        .map((day) => {
                          const dayData = profile.days[day];
                          const customGame = progress.customGames?.[day];
                          const activeGame = customGame || dayData?.miniGame;
                          const isCompleted = Boolean(progress.completedGames?.[day]);
                          const isOpened = progress.openedDays.includes(day);
                          if (!activeGame) return null;

                          const labelMap: Record<string, string> = {
                            sudoku: 'Sudoku',
                            crossword: 'Mots fléchés',
                            memory: 'Memory',
                            wordsearch: 'Mots mêlés',
                            wordle: 'Mot mystère',
                            quiz: 'Quiz',
                            sliding: 'Puzzle photo',
                            riddle: 'Énigme',
                          };

                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                setDrawerOpen(false);
                                onOrnamentClick(day);
                              }}
                              className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12271F] p-3 text-left transition-colors hover:border-[#E5A95C]/45 hover:bg-[#183329]"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5A95C]/40 bg-[#D97736]/25 text-xs font-bold text-[#F6D28B] tabular-nums">
                                  {day}
                                </span>
                                <div>
                                  <p className="text-xs font-semibold text-white">
                                    {activeGame.title || labelMap[activeGame.type] || 'Mini-jeu'}
                                  </p>
                                  <p className="text-[10px] text-[#9CB3A8]">
                                    {labelMap[activeGame.type] || activeGame.type} ·{' '}
                                    {isOpened ? 'Case ouverte' : 'À découvrir'}
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0">
                                {isCompleted ? (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-[#6EE7B7]/40 bg-[#123828] px-2 py-0.5 text-[10px] font-semibold text-[#6EE7B7]">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span>Réussi</span>
                                  </span>
                                ) : (
                                  <span className="rounded-md border border-white/10 bg-[#0B1A14] px-2 py-0.5 text-[10px] text-[#CBDAD3]">
                                    Jouer
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              ) : (
                /* Vue Diaporama Album Souvenirs de décembre */
                albumSurprise && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAlbumIndex(
                            (safeAlbumIdx - 1 + sortedOpened.length) %
                              sortedOpened.length
                          )
                        }
                        disabled={sortedOpened.length <= 1}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/10 bg-[#142B22] text-[#E2ECE7] disabled:opacity-40"
                        aria-label="Souvenir précédent"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <div className="text-center">
                        <p className="font-display text-lg font-semibold text-white">
                          {albumDay} Décembre
                        </p>
                        <p className="text-[11px] text-[#9CB3A8] tabular-nums">
                          Souvenir {safeAlbumIdx + 1} / {sortedOpened.length}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setAlbumIndex((safeAlbumIdx + 1) % sortedOpened.length)
                        }
                        disabled={sortedOpened.length <= 1}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/10 bg-[#142B22] text-[#E2ECE7] disabled:opacity-40"
                        aria-label="Souvenir suivant"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#12271F] p-4 space-y-3">
                      {albumSurprise.videoUrl && (
                        <div className="flex items-center gap-2 rounded-xl bg-[#081510] px-3 py-2 text-xs text-[#F6D28B]">
                          <Film className="h-4 w-4 shrink-0" />
                          <span>Contient une vidéo souvenir</span>
                        </div>
                      )}

                      {albumSurprise.imageUrl && (
                        <div className="overflow-hidden rounded-xl bg-[#081510]">
                          <HeicAwareImage
                            src={albumSurprise.imageUrl}
                            alt={`Souvenir du ${albumDay} décembre`}
                            isHeic={albumSurprise.imageIsHeic}
                            className="max-h-60 w-full object-contain"
                          />
                        </div>
                      )}

                      {albumSurprise.text && (
                        <p className="font-display text-sm italic leading-relaxed text-[#F2F6F4]">
                          « {albumSurprise.text} »
                        </p>
                      )}

                      {albumSurprise.voucherText && (
                        <p className="rounded-xl border border-[#E5A95C]/30 bg-[#0A1A14] p-3 text-xs text-[#F6D28B]">
                          Bon : {albumSurprise.voucherText}
                        </p>
                      )}

                      {(progress.reactions?.[albumDay] ||
                        progress.notes?.[albumDay]) && (
                        <div className="border-t border-white/10 pt-3 text-xs text-[#CBDAD3] space-y-1">
                          {progress.reactions?.[albumDay] && (
                            <p className="font-medium text-[#E5A95C]">
                              Réaction : {REACTION_LABELS[progress.reactions[albumDay]]}
                            </p>
                          )}
                          {progress.notes?.[albumDay] && (
                            <p className="italic text-[#D0DDD6]">
                              Mot : « {progress.notes[albumDay]} »
                            </p>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onOrnamentClick(albumDay);
                        }}
                        className="w-full min-h-[40px] rounded-xl bg-[#D97736]/25 border border-[#E5A95C]/35 text-xs font-medium text-[#F6D28B] hover:bg-[#D97736]/35"
                      >
                        Ouvrir la carte complète
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
