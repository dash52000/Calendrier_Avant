import {Gift, Heart, Lock, Sparkles, Star, Ticket, X} from 'lucide-react';
import React, {useState} from 'react';
import {getOrnamentLayout} from '../data/ornamentLayout';
import {AdventProfile, ProfileProgress} from '../types/advent';
import {getChristmasCountdownText, getDayState} from '../utils/dateLogic';
import {OrnamentButton} from './OrnamentButton';
import {TreeGiftsPile} from './TreeGiftsPile';
import {TreeSvgFallback} from './TreeSvgFallback';

interface AdventTreeStageProps {
  profile: AdventProfile;
  progress: ProfileProgress;
  effectiveDecemberDay: number;
  previewUnlocked: boolean;
  simulatedDay: number | null;
  shakingDay: number | null;
  lockedNotice: string | null;
  loadingContent: boolean;
  onOrnamentClick: (day: number) => void;
  onOpenSettings: () => void;
}

const FINALE_STARS = [
  {x: '55%', y: '10%', delay: '0s'},
  {x: '38%', y: '24%', delay: '0.5s'},
  {x: '72%', y: '28%', delay: '1.1s'},
  {x: '28%', y: '44%', delay: '0.3s'},
  {x: '79%', y: '46%', delay: '1.4s'},
  {x: '46%', y: '56%', delay: '0.8s'},
  {x: '22%', y: '67%', delay: '1.7s'},
  {x: '76%', y: '69%', delay: '0.2s'},
];

export const AdventTreeStage: React.FC<AdventTreeStageProps> = ({
  profile,
  progress,
  effectiveDecemberDay,
  previewUnlocked,
  simulatedDay,
  shakingDay,
  lockedNotice,
  loadingContent,
  onOrnamentClick,
  onOpenSettings,
}) => {
  const [treeImgError, setTreeImgError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openedCount = progress.openedDays.length;
  const isGrandFinale = progress.openedDays.includes(24);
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
    {left: '0%', top: '50%', emberX: '6%', emberY: '60%'},
    {left: '0%', top: '44%', emberX: '7%', emberY: '56%'},
    {left: '0%', top: '65%', emberX: '7%', emberY: '75%'},
  ];
  const hearth =
    hearthPositions[profile.treeFallbackIndex % hearthPositions.length];

  return (
    <section className="relative flex h-[calc(100dvh-3.5rem)] w-full items-center justify-center overflow-hidden bg-[#090705]">
      {/* Halo tamisé d'ambiance autour du cadre sur écrans larges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_75%_at_50%_50%,rgba(217,119,54,0.16),rgba(16,36,28,0.22)_55%,#07120E_100%)]"
      />

      {/* Cadre 9:16 dimensionné pour occuper tout l'écran disponible sans JAMAIS rogner l'image */}
      <div
        style={{
          width: 'min(100vw, calc((100dvh - 3.5rem) * 9 / 16))',
          height: 'min(calc(100dvh - 3.5rem), calc(100vw * 16 / 9))',
        }}
        className="relative z-10 overflow-hidden bg-[#120D0A] shadow-[0_0_90px_rgba(0,0,0,0.95)]"
      >
        {/* Illustration de secours SVG du salon chaleureux */}
        <TreeSvgFallback variant={profile.treeFallbackIndex} />

        {/* Image affichée EN ENTIER (object-contain, zéro rognage) */}
        {!treeImgError && (
          <img
            src={profile.treeImageUrl}
            alt={`Sapin de Noël de ${profile.name} dans un salon chaleureux`}
            referrerPolicy="no-referrer"
            onError={() => setTreeImgError(true)}
            className="absolute inset-0 h-full w-full object-contain"
          />
        )}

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
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_14%,rgba(246,210,139,0.28),transparent_58%)]" />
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

        {/* Discret bandeau supérieur transparent avec compte à rebours */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between bg-gradient-to-b from-[#080705]/75 via-[#080705]/30 to-transparent px-3.5 pt-2.5 pb-6">
          <div>
            <p className="font-display text-base sm:text-lg font-semibold text-white drop-shadow">
              {profile.name}
            </p>
            <p className="text-[11px] text-[#F2E4D0]/95 tabular-nums drop-shadow">
              <span>{openedCount} / 24</span>
              <span aria-hidden="true" className="mx-1.5 text-[#F6D28B]/70">
                ·
              </span>
              <span className="text-[#F6D28B]">
                {isGrandFinale ? 'Étoile de Noël illuminée' : countdownText}
              </span>
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {effectiveDecemberDay === 0 && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#E5A95C]/40 bg-[#0A1712]/75 px-2.5 py-1 text-[11px] font-medium text-[#F6D28B] backdrop-blur-sm hover:bg-[#142B22]"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Tester</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0A1712]/75 px-2.5 py-1 text-[11px] font-medium text-[#F2F6F4] backdrop-blur-sm transition-colors hover:bg-[#142B22]"
              title="Voir les cadeaux, réactions et bons ouverts"
            >
              <Gift className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
              <span className="tabular-nums">{openedCount}</span>
            </button>
          </div>
        </div>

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
            return (
              <OrnamentButton
                key={ornament.day}
                ornament={ornament}
                state={state}
                isShaking={shakingDay === ornament.day}
                hasVoucher={Boolean(dayData?.voucherText)}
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

      {/* Tiroir discret des souvenirs, réactions & bons ouverts */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-sm flex-col border-l border-white/10 bg-[#0E2019] p-6 text-[#F2F6F4] shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#E5A95C]">
                  Salon de {profile.name} · {countdownText}
                </p>
                <h2 className="font-display text-xl font-semibold text-white">
                  Cadeaux ouverts ({openedCount} / 24)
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
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {sortedOpened.map((day) => {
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
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};
