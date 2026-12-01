// ============================================================================
// CONFIGURATION GOOGLE DRIVE (LECTURE SEULE SANS CONNEXION)
// Remplacez ces constantes par votre clé API Google Cloud et l'ID du dossier
// racine Google Drive partagé en mode "Tous les utilisateurs disposant du lien".
// Tant que ces valeurs restent vides, l'application démarre sur la démo intégrée.
// ============================================================================
export const GOOGLE_API_KEY = 'AIzaSyDKUz3CHWYm1P7SBMZUZ0ev5f-BQWfVosk';
export const ROOT_FOLDER_ID = '1ziEfnNtYrj4QSFPmdoGy3tuEcemdt-wu';

// Code PIN par défaut pour accéder au Mode Aperçu et aux réglages Drive
export const DEFAULT_ADMIN_PIN = '1225';

// Clés de persistance localStorage
export const STORAGE_KEYS = {
  SETTINGS: 'avent_famille_settings_v1',
  PROGRESS: 'avent_famille_progress_v1',
} as const;

// Collection d'illustrations de sapins (ratio 9:16) attribuées aux profils
// Si un fichier "arbre.png" ou "arbre.jpg" existe dans le sous-dossier Drive,
// il est utilisé prioritairement à la place de cette collection.
export const TREE_GALLERY: string[] = [
  '/src/assets/images/centered_salon_tree_1_1796116661400.jpg',
  '/src/assets/images/centered_salon_tree_2_1796116662675.jpg',
  '/src/assets/images/centered_salon_tree_3_1796116664273.jpg',
];

// Photos de démonstration pour les surprises intégrées
export const DEMO_IMAGES = {
  cocoa: '/src/assets/images/demo_cocoa_1796107705828.jpg',
  cookies: '/src/assets/images/demo_cookies_1796107707558.jpg',
  lantern: '/src/assets/images/demo_lantern_1796107707040.jpg',
} as const;

export function isDriveConfigured(apiKey: string, folderId: string): boolean {
  const cleanKey = apiKey.trim();
  const cleanFolder = folderId.trim();
  return (
    cleanKey.length > 10 &&
    cleanFolder.length > 8 &&
    !cleanKey.includes('VOTRE_') &&
    !cleanFolder.includes('VOTRE_')
  );
}
