import {ArrowRight, FolderOpen, Sparkles} from 'lucide-react';
import React, {useState} from 'react';
import {AdventProfile, DataSourceMode, ProfileProgress} from '../types/advent';
import {SnowCanvas} from './SnowCanvas';
import {TreeSvgFallback} from './TreeSvgFallback';

interface ProfileSelectorProps {
  profiles: AdventProfile[];
  progressMap: Record<string, ProfileProgress>;
  lastProfileId: string | null;
  sourceMode: DataSourceMode;
  previewUnlocked: boolean;
  effectiveDecemberDay: number;
  loading: boolean;
  error: string | null;
  onSelectProfile: (profileId: string) => void;
  onOpenSettings: () => void;
  onRetryDrive: () => void;
}

export const ProfileSelector: React.FC<ProfileSelectorProps> = ({
  profiles,
  progressMap,
  lastProfileId,
  sourceMode,
  previewUnlocked,
  effectiveDecemberDay,
  loading,
  error,
  onSelectProfile,
  onOpenSettings,
  onRetryDrive,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const dateSummary = previewUnlocked
    ? `Mode Aperçu actif · ${effectiveDecemberDay} / 24 jours débloqués`
    : effectiveDecemberDay > 0
      ? `${effectiveDecemberDay} décembre · ${effectiveDecemberDay} cases disponibles`
      : 'Ouverture le 1er décembre · Mode Aperçu disponible dans les réglages';

  return (
    <section className="relative min-h-[calc(100dvh-3.5rem)] overflow-hidden px-4 py-8 sm:px-6 sm:py-12">
      <SnowCanvas density={40} className="opacity-70" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#9CB3A8]">
            <span>
              {sourceMode === 'drive' ? 'Google Drive connecté' : 'Calendrier de démonstration'}
            </span>
            <span aria-hidden="true" className="mx-2 text-[#5E786D]">
              ·
            </span>
            <span>{dateSummary}</span>
          </p>

          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F2F6F4] sm:text-5xl [text-wrap:balance]">
            Qui ouvre son calendrier ?
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#B6C7BF] sm:text-base">
            Choisissez votre sapin dans la forêt enchantée pour découvrir la surprise du jour,
            relire vos cartes et utiliser vos bons privilèges.
          </p>
        </div>

        {error && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#D97736]/35 bg-[#192821] p-4 text-sm text-[#F6D28B] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-white">Impossible de lire le dossier Google Drive</p>
              <p className="mt-0.5 text-xs text-[#D0DDD6]">{error}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRetryDrive}
                className="min-h-[44px] rounded-xl border border-white/15 bg-[#10241C] px-4 py-2 text-xs font-medium text-white hover:bg-[#163025]"
              >
                Réessayer
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[44px] rounded-xl bg-[#D97736] px-4 py-2 text-xs font-medium text-white hover:bg-[#c5672a]"
              >
                Configurer
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#0E2019] p-4"
              >
                <div className="aspect-[3/4] w-full animate-pulse rounded-xl bg-[#163025]" />
                <div className="mt-4 h-6 w-1/2 animate-pulse rounded bg-[#163025]" />
                <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-[#163025]" />
              </div>
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0E2019] p-8 text-center">
            <FolderOpen className="mx-auto h-10 w-10 text-[#E5A95C]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-2xl font-semibold text-white">
              Aucun profil détecté
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#B6C7BF]">
              Créez un sous-dossier par personne dans votre dossier Google Drive racine, ou
              basculez sur le calendrier de démonstration dans les réglages.
            </p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D97736] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c5672a]"
            >
              Ouvrir les réglages
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((profile) => {
              const progress = progressMap[profile.id];
              const openedCount = progress?.openedDays.length ?? 0;
              const isLastVisited = profile.id === lastProfileId;
              const imgFailed = failedImages[profile.id];

              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => onSelectProfile(profile.id)}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] ${
                    isLastVisited
                      ? 'border-[#E5A95C]/50 bg-[#122920] shadow-[0_18px_40px_-15px_rgba(217,119,54,0.28)]'
                      : 'border-white/10 bg-[#0E2019] hover:border-[#E5A95C]/35 hover:bg-[#132920]'
                  }`}
                >
                  <div className="relative aspect-[9/16] w-full overflow-hidden bg-[#081510]">
                    <TreeSvgFallback variant={profile.treeFallbackIndex} />
                    {!imgFailed && (
                      <img
                        src={profile.treeImageUrl}
                        alt={`Sapin de ${profile.name}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({...prev, [profile.id]: true}))
                        }
                        className="absolute inset-0 h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07120E] via-[#07120E]/20 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-5">
                      {isLastVisited && (
                        <p className="mb-1 text-xs font-medium text-[#E5A95C]">
                          Dernier calendrier ouvert
                        </p>
                      )}
                      <h2 className="font-display text-2xl font-semibold text-white">
                        {profile.name}
                      </h2>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#CBDAD3]">
                        <span className="tabular-nums">
                          {openedCount} / 24 surprises ouvertes
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#F6D28B] transition-transform duration-200 group-hover:translate-x-0.5">
                          Ouvrir
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#8CA498]">
          <p className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
            <span>
              {sourceMode === 'demo'
                ? 'Vous explorez actuellement le jeu de démonstration intégré.'
                : 'Synchronisé en lecture seule avec votre dossier Google Drive public.'}
            </span>
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] font-medium text-[#E5A95C] underline-offset-4 hover:underline"
          >
            {sourceMode === 'demo'
              ? 'Connecter mon Google Drive ou activer le Mode Aperçu'
              : 'Paramètres Drive & Mode Aperçu'}
          </button>
        </div>
      </div>
    </section>
  );
};
