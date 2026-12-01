import {TREE_GALLERY} from '../config/adventConfig';
import {AdventProfile, DaySurprise} from '../types/advent';

interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/files';

function buildDriveMediaUrl(fileId: string, apiKey: string): string {
  return `${DRIVE_API_BASE}/${encodeURIComponent(fileId)}?alt=media&key=${encodeURIComponent(apiKey)}`;
}

async function fetchDriveJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    let reason = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as {error?: {message?: string}};
      if (errBody?.error?.message) {
        reason = errBody.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(`Google Drive API : ${reason}`);
  }
  return (await response.json()) as T;
}

/**
 * Liste les sous-dossiers directs du dossier racine Google Drive.
 * Chaque sous-dossier représente un profil utilisateur.
 */
export async function fetchDriveProfiles(
  apiKey: string,
  rootFolderId: string
): Promise<AdventProfile[]> {
  const query = `'${rootFolderId.replace(/'/g, "\\'")}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `${DRIVE_API_BASE}?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType)&orderBy=name&pageSize=50&key=${encodeURIComponent(
    apiKey
  )}`;

  const data = await fetchDriveJson<{files?: DriveFileEntry[]}>(url);
  const folders = data.files ?? [];

  return folders.map((folder, index) => {
    const fallbackIdx = index % TREE_GALLERY.length;
    return {
      id: folder.id,
      name: folder.name,
      treeImageUrl: TREE_GALLERY[fallbackIdx],
      treeFallbackIndex: fallbackIdx,
      isCustomDriveTree: false,
      days: {},
      loaded: false,
    };
  });
}

/**
 * Charge le contenu complet d'un sous-dossier de profil (arbre personnalisé + jours 01 à 24).
 * Conventions reconnues :
 * - arbre.png / arbre.jpg / arbre.jpeg / arbre.webp / arbre.heic -> décor prioritaire de l'arbre
 * - 01.jpg / 01.png / 01.webp / 01.heic (ou 1.jpg) -> photo du jour
 * - 01.mp4 / 01.mov / 01.m4v / 01.webm -> vidéo du jour
 * - 01.txt (ou 1.txt) -> texte / mot doux du jour
 * - 01_bon.txt (ou 1_bon.txt) -> bon cadeau / ticket privilège
 */
export async function fetchDriveProfileContents(
  apiKey: string,
  profile: AdventProfile
): Promise<AdventProfile> {
  const query = `'${profile.id.replace(/'/g, "\\'")}' in parents and trashed = false`;
  const url = `${DRIVE_API_BASE}?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType)&pageSize=200&key=${encodeURIComponent(apiKey)}`;

  const data = await fetchDriveJson<{files?: DriveFileEntry[]}>(url);
  const files = data.files ?? [];

  let customTreeUrl = profile.treeImageUrl;
  let treeImageIsHeic = false;
  let isCustomDriveTree = false;

  const daysMap: Record<number, DaySurprise> = {};
  for (let d = 1; d <= 24; d++) {
    daysMap[d] = {day: d, hasContent: false};
  }

  const textFetchTasks: Array<Promise<void>> = [];

  for (const file of files) {
    const lowerName = file.name.trim().toLowerCase();
    const mime = file.mimeType.toLowerCase();

    // Vérification du visuel d'arbre personnalisé prioritaire
    const treeMatch = /^arbre\.(png|jpe?g|webp|heic|heif)$/i.exec(lowerName);
    if (treeMatch) {
      const treeExt = treeMatch[1].toLowerCase();
      customTreeUrl = buildDriveMediaUrl(file.id, apiKey);
      treeImageIsHeic =
        treeExt === 'heic' ||
        treeExt === 'heif' ||
        mime === 'image/heic' ||
        mime === 'image/heif';
      isCustomDriveTree = true;
      continue;
    }

    // Convention de fichiers 01..24 (images dont HEIC iPhone, vidéos, textes, bons privilèges)
    const match =
      /^0?([1-9]|1\d|2[0-4])(?:(_bon))?\.(jpg|jpeg|png|webp|heic|heif|mp4|webm|mov|m4v|3gp|txt)$/i.exec(
        lowerName
      );
    if (!match) continue;

    const dayNum = parseInt(match[1], 10);
    const isVoucher = Boolean(match[2]);
    const ext = match[3].toLowerCase();

    if (dayNum < 1 || dayNum > 24) continue;

    if (ext === 'txt') {
      const mediaUrl = buildDriveMediaUrl(file.id, apiKey);
      textFetchTasks.push(
        fetch(mediaUrl)
          .then(async (res) => {
            if (!res.ok) return;
            const content = (await res.text()).trim();
            if (!content) return;
            if (isVoucher) {
              daysMap[dayNum].voucherText = content;
            } else {
              daysMap[dayNum].text = content;
            }
            daysMap[dayNum].hasContent = true;
          })
          .catch(() => {
            // Tolérance aux erreurs individuelles de lecture
          })
      );
    } else if (
      !isVoucher &&
      (ext === 'mp4' ||
        ext === 'webm' ||
        ext === 'mov' ||
        ext === 'm4v' ||
        ext === '3gp' ||
        mime.startsWith('video/'))
    ) {
      daysMap[dayNum].videoUrl = buildDriveMediaUrl(file.id, apiKey);
      daysMap[dayNum].hasContent = true;
    } else if (!isVoucher) {
      daysMap[dayNum].imageUrl = buildDriveMediaUrl(file.id, apiKey);
      daysMap[dayNum].imageIsHeic =
        ext === 'heic' ||
        ext === 'heif' ||
        mime === 'image/heic' ||
        mime === 'image/heif';
      daysMap[dayNum].hasContent = true;
    }
  }

  await Promise.allSettled(textFetchTasks);

  return {
    ...profile,
    treeImageUrl: customTreeUrl,
    treeImageIsHeic,
    isCustomDriveTree,
    days: daysMap,
    loaded: true,
  };
}
