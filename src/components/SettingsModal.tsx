import {CheckCircle2, FolderSync, KeyRound, Lock, RotateCcw, Sparkles, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import React, {useEffect, useState} from 'react';
import {DEFAULT_ADMIN_PIN, GOOGLE_API_KEY, ROOT_FOLDER_ID} from '../config/adventConfig';
import {
  AdventProfile,
  AppSettings,
  DataSourceMode,
  DayMiniGame,
  ProfileProgress,
} from '../types/advent';
import {MiniGameEditor} from './MiniGameEditor';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  profiles: AdventProfile[];
  progressMap: Record<string, ProfileProgress>;
  sourceMode: DataSourceMode;
  onClose: () => void;
  onUnlockSession: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onConnectDrive: (apiKey: string, folderId: string) => Promise<{ok: boolean; message: string}>;
  onUseDemo: () => void;
  onSaveGameToSite: (
    profileId: string,
    day: number,
    miniGame: DayMiniGame | null
  ) => Promise<void>;
  onBatchSaveGamesToSite: (
    profileId: string,
    updates: Record<number, DayMiniGame | null>
  ) => Promise<void>;
  onRefreshDriveProfile: (profileId: string) => Promise<void>;
  onResetProfileProgress: (profileId: string) => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  profiles,
  progressMap,
  sourceMode,
  onClose,
  onUnlockSession,
  onUpdateSettings,
  onConnectDrive,
  onUseDemo,
  onSaveGameToSite,
  onBatchSaveGamesToSite,
  onRefreshDriveProfile,
  onResetProfileProgress,
  onResetProgress,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [unlockedInModal, setUnlockedInModal] = useState(settings.previewUnlocked);

  const [apiKeyInput, setApiKeyInput] = useState(
    settings.customApiKey || GOOGLE_API_KEY
  );
  const [folderIdInput, setFolderIdInput] = useState(
    settings.customRootFolderId || ROOT_FOLDER_ID
  );
  const [testingDrive, setTestingDrive] = useState(false);
  const [driveFeedback, setDriveFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmProfileReset, setConfirmProfileReset] = useState(false);
  const [selectedResetProfileId, setSelectedResetProfileId] = useState<string>(
    settings.activeProfileId ?? profiles[0]?.id ?? ''
  );

  useEffect(() => {
    if (isOpen) {
      setPinInput('');
      setPinError(false);
      setDriveFeedback(null);
      setConfirmReset(false);
      setConfirmProfileReset(false);
      setSelectedResetProfileId(settings.activeProfileId ?? profiles[0]?.id ?? '');
      setApiKeyInput(settings.customApiKey || GOOGLE_API_KEY);
      setFolderIdInput(settings.customRootFolderId || ROOT_FOLDER_ID);
      setUnlockedInModal(settings.previewUnlocked);
    }
  }, [
    isOpen,
    settings.customApiKey,
    settings.customRootFolderId,
    settings.previewUnlocked,
    settings.activeProfileId,
    profiles,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === DEFAULT_ADMIN_PIN) {
      setUnlockedInModal(true);
      setPinError(false);
      onUnlockSession();
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  const handleDriveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingDrive(true);
    setDriveFeedback(null);
    const result = await onConnectDrive(apiKeyInput.trim(), folderIdInput.trim());
    setDriveFeedback(result);
    setTestingDrive(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.2}}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
        >
          <motion.div
            initial={{opacity: 0, y: 44, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 36, scale: 0.98}}
            transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-white/12 bg-[#0E2019] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#F2F6F4] shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl sm:p-7"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25 sm:hidden"
            />
            <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#E5A95C]">Administration</p>
            <h2
              id="settings-modal-title"
              className="mt-1 font-display text-2xl font-semibold text-white"
            >
              Réglages & Mode Aperçu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#142B22] text-[#CBDAD3] hover:text-white"
            aria-label="Fermer les réglages"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!unlockedInModal ? (
          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#12271F] p-5">
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#E2ECE7]">
                <Lock className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
                <span>Accès protégé par code PIN</span>
              </div>
              <p className="mt-1.5 text-xs text-[#9CB3A8]">
                Entrez le code PIN (par défaut <strong className="text-white tabular-nums">1225</strong>)
                pour activer le Mode Aperçu ou configurer Google Drive.
              </p>

              <div className="mt-4 flex items-center gap-3">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => {
                    setPinError(false);
                    setPinInput(e.target.value);
                  }}
                  placeholder="Code PIN (1225)"
                  autoFocus
                  className={`min-h-[44px] w-full rounded-xl border bg-[#07120E] px-4 py-2 text-sm text-white placeholder-[#5E786D] focus:outline-none focus:ring-2 focus:ring-[#E5A95C] tabular-nums ${
                    pinError ? 'border-red-400 animate-gentle-shake' : 'border-white/15'
                  }`}
                />
                <button
                  type="submit"
                  className="min-h-[44px] shrink-0 rounded-xl bg-[#D97736] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#c5672a]"
                >
                  Déverrouiller
                </button>
              </div>

              {pinError && (
                <p className="mt-2 text-xs font-medium text-red-300">
                  Code PIN incorrect. Indice : Noël s'écrit 1225.
                </p>
              )}
            </div>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Section 1 : Mode Aperçu */}
            <div className="rounded-2xl border border-white/10 bg-[#12271F] p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
                    Mode Aperçu (Test des 24 cases)
                  </h3>
                  <p className="mt-1 text-xs text-[#9CB3A8]">
                    Débloque les cases sans attendre la date réelle de décembre.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.previewUnlocked}
                  onClick={() =>
                    onUpdateSettings({
                      previewUnlocked: !settings.previewUnlocked,
                    })
                  }
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    settings.previewUnlocked
                      ? 'border-[#E5A95C] bg-[#D97736]'
                      : 'border-white/15 bg-[#07120E]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      settings.previewUnlocked ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {settings.previewUnlocked && (
                <div className="mt-4 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between text-xs text-[#CBDAD3]">
                    <span>Jour de décembre simulé</span>
                    <span className="font-semibold text-[#F6D28B] tabular-nums">
                      {settings.simulatedDay === null
                        ? 'Tous (24 / 24)'
                        : `${settings.simulatedDay} décembre`}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={24}
                      value={settings.simulatedDay ?? 24}
                      onChange={(e) =>
                        onUpdateSettings({simulatedDay: Number(e.target.value)})
                      }
                      className="h-2 w-full accent-[#D97736]"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({simulatedDay: null})}
                      className="min-h-[36px] shrink-0 rounded-lg border border-white/10 bg-[#0E2019] px-3 text-xs font-medium text-[#E2ECE7] hover:bg-[#163025]"
                    >
                      Tout (24)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Section 2 : Google Drive Public */}
            <form
              onSubmit={(e) => void handleDriveSubmit(e)}
              className="rounded-2xl border border-white/10 bg-[#12271F] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <FolderSync className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
                  Dossier Google Drive public
                </h3>
                <span className="text-xs text-[#9CB3A8]">
                  {sourceMode === 'drive' ? 'Connecté' : 'Démo active'}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="drive-api-key"
                    className="block text-xs font-medium text-[#CBDAD3]"
                  >
                    Clé API Google (Drive API v3 activée)
                  </label>
                  <div className="relative mt-1">
                    <KeyRound
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F8B7E]"
                      aria-hidden="true"
                    />
                    <input
                      id="drive-api-key"
                      type="text"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder="AIzaSy..."
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#07120E] py-2 pl-9 pr-3 text-xs text-white placeholder-[#5E786D] focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="drive-folder-id"
                    className="block text-xs font-medium text-[#CBDAD3]"
                  >
                    ID du dossier racine public
                  </label>
                  <input
                    id="drive-folder-id"
                    type="text"
                    value={folderIdInput}
                    onChange={(e) => setFolderIdInput(e.target.value)}
                    placeholder="1AbCdEfGhIjKlMnOpQrStUvWxYz"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-2 text-xs text-white placeholder-[#5E786D] focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
                  />
                </div>
              </div>

              {driveFeedback && (
                <p
                  className={`mt-3 flex items-center gap-2 text-xs font-medium ${
                    driveFeedback.ok ? 'text-[#6EE7B7]' : 'text-red-300'
                  }`}
                >
                  {driveFeedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  <span>{driveFeedback.message}</span>
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={testingDrive}
                  className="min-h-[44px] flex-1 rounded-xl bg-[#D97736] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c5672a] disabled:opacity-60"
                >
                  {testingDrive ? 'Connexion...' : 'Tester & Connecter Drive'}
                </button>
                {sourceMode === 'drive' && (
                  <button
                    type="button"
                    onClick={onUseDemo}
                    className="min-h-[44px] rounded-xl border border-white/15 bg-[#0E2019] px-4 py-2 text-xs font-medium text-[#E2ECE7] hover:bg-[#163025]"
                  >
                    Revenir à la démo
                  </button>
                )}
              </div>

              <div className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-[#8CA498] space-y-1">
                <p className="font-medium text-[#CBDAD3]">Convention de nommage Google Drive :</p>
                <p>
                  Créez un sous-dossier par personne (<code className="text-[#E5A95C]">Léa/</code>), puis placez pour chaque jour (<code className="text-[#CBDAD3]">01</code> à <code className="text-[#CBDAD3]">24</code>) :
                </p>
                <p>
                  <code className="text-[#CBDAD3]">01.jpg</code> (.png/.webp/.heic) pour la photo ·{' '}
                  <code className="text-[#CBDAD3]">01.mp4</code> (.mov/.m4v/.webm) pour une vidéo ·{' '}
                  <code className="text-[#CBDAD3]">01.txt</code> pour le mot doux ·{' '}
                  <code className="text-[#CBDAD3]">01_bon.txt</code> pour un bon privilège ·{' '}
                  <code className="text-[#CBDAD3]">01_sudoku.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_motsfleches.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_memory.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_motsmeles.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_motmystere.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_quiz.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_puzzle.txt</code> /{' '}
                  <code className="text-[#CBDAD3]">01_enigme.txt</code> pour les mini-jeux ·{' '}
                  <code className="text-[#CBDAD3]">arbre.png</code> (.jpg/.heic) pour un sapin sur mesure.
                </p>
              </div>
            </form>

            {/* Section 2.5 : Éditeur de mini-jeux & Tutoriel */}
            <MiniGameEditor
              profiles={profiles}
              progressMap={progressMap}
              sourceMode={sourceMode}
              defaultProfileId={settings.activeProfileId}
              onSaveGameToSite={onSaveGameToSite}
              onBatchSaveGamesToSite={onBatchSaveGamesToSite}
              onDriveFileUploaded={onRefreshDriveProfile}
            />

            {/* Section 3 : Réinitialisation partagée par profil ou globale */}
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#12271F] p-4">
              <div>
                <p className="text-xs font-semibold text-white">Progression partagée</p>
                <p className="text-[11px] text-[#9CB3A8]">
                  Réinitialisez un seul membre de la famille ou l'ensemble des profils (synchronisé sur tout le site).
                </p>
              </div>

              {profiles.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <select
                    value={selectedResetProfileId}
                    onChange={(e) => {
                      setSelectedResetProfileId(e.target.value);
                      setConfirmProfileReset(false);
                    }}
                    aria-label="Profil à réinitialiser"
                    className="min-h-[40px] flex-1 rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  {!confirmProfileReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmProfileReset(true)}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-[#CBDAD3] hover:bg-white/5 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Réinitialiser ce profil
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedResetProfileId) {
                          onResetProfileProgress(selectedResetProfileId);
                        }
                        setConfirmProfileReset(false);
                      }}
                      className="min-h-[40px] shrink-0 rounded-xl bg-red-600/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                    >
                      Confirmer ce profil
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-3">
                <span className="text-[11px] text-[#9CB3A8]">
                  Tout réinitialiser pour tout le monde
                </span>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-[#CBDAD3] hover:bg-white/5 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Tout réinitialiser
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="min-h-[40px] shrink-0 rounded-xl bg-red-600/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    Confirmer tout
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
