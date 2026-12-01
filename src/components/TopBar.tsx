import {ArrowLeftRight, Music, RefreshCw, Settings, Volume2, VolumeX} from 'lucide-react';
import React from 'react';
import {PWAInstallButton} from './PWAInstallButton';

interface TopBarProps {
  hasActiveProfile: boolean;
  onChangeProfile: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicBoxEnabled: boolean;
  onToggleMusicBox: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  onOpenSettings: () => void;
  previewUnlocked: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  hasActiveProfile,
  onChangeProfile,
  soundEnabled,
  onToggleSound,
  musicBoxEnabled,
  onToggleMusicBox,
  onRefresh,
  refreshing,
  onOpenSettings,
  previewUnlocked,
}) => {
  const musicActive = soundEnabled && musicBoxEnabled;

  return (
    <header className="sticky top-0 z-30 border-b border-white/8 bg-[#07120E]/82 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <button
          type="button"
          onClick={hasActiveProfile ? onChangeProfile : undefined}
          className={`font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F6D28B] whitespace-nowrap shrink-0 text-left ${
            hasActiveProfile
              ? 'cursor-pointer hover:text-[#FFE3AD] transition-colors active:scale-95'
              : 'cursor-default'
          }`}
        >
          L'Avent en Famille
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {hasActiveProfile && (
            <button
              type="button"
              onClick={onChangeProfile}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#10241C] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#E2ECE7] transition-all active:scale-95 hover:bg-[#163025] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
              <span className="hidden sm:inline">Changer de profil</span>
              <span className="sm:hidden">Profils</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#10241C]/80 text-[#CBDAD3] transition-all active:scale-95 hover:bg-[#163025] hover:text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C]"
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
            className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] ${
              musicActive
                ? 'border-[#E5A95C]/45 bg-[#D97736]/20 text-[#F6D28B]'
                : 'border-white/10 bg-[#10241C]/80 text-[#7D9489] hover:bg-[#163025] hover:text-white'
            }`}
            aria-label={
              musicActive
                ? 'Arrêter la boîte à musique de Noël'
                : 'Jouer la boîte à musique de Noël'
            }
            title={
              musicActive
                ? 'Boîte à musique activée'
                : 'Boîte à musique de Noël (cliquer pour activer)'
            }
          >
            <Music className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#10241C]/80 text-[#CBDAD3] transition-all active:scale-95 hover:bg-[#163025] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C]"
            aria-label={soundEnabled ? 'Couper les sons festifs' : 'Activer les sons festifs'}
            title={soundEnabled ? 'Sons festifs activés' : 'Sons festifs coupés'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#7D9489]" aria-hidden="true" />
            )}
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenSettings}
            className={`relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A95C] ${
              previewUnlocked
                ? 'border-[#E5A95C]/45 bg-[#D97736]/20 text-[#F6D28B]'
                : 'border-white/10 bg-[#10241C]/80 text-[#9CB3A8] hover:bg-[#163025] hover:text-white'
            }`}
            aria-label="Réglages et Mode Aperçu"
            title={
              previewUnlocked
                ? 'Réglages (Mode Aperçu actif)'
                : 'Réglages Google Drive et Mode Aperçu'
            }
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
