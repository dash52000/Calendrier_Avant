const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

export interface ExistingDriveFileInfo {
  id: string;
  name: string;
}

export async function checkExistingDriveFile(
  accessToken: string,
  folderId: string,
  fileName: string
): Promise<ExistingDriveFileInfo | null> {
  const safeFolder = folderId.replace(/'/g, "\\'");
  const safeName = fileName.replace(/'/g, "\\'");
  const query = `'${safeFolder}' in parents and name = '${safeName}' and trashed = false`;

  const url = `${DRIVE_FILES_API}?q=${encodeURIComponent(
    query
  )}&fields=files(id,name)&pageSize=5`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    let message = `Erreur Google Drive (${res.status})`;
    try {
      const err = (await res.json()) as {error?: {message?: string}};
      if (err?.error?.message) message = err.error.message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  const data = (await res.json()) as {files?: ExistingDriveFileInfo[]};
  return data.files?.[0] ?? null;
}

export async function uploadTextFileToDrive(params: {
  accessToken: string;
  folderId: string;
  fileName: string;
  content: string;
  existingFileId?: string;
}): Promise<{id: string; name: string; action: 'created' | 'updated'}> {
  const {accessToken, folderId, fileName, content, existingFileId} = params;

  if (existingFileId) {
    const updateUrl = `${DRIVE_UPLOAD_API}/${encodeURIComponent(
      existingFileId
    )}?uploadType=media`;

    const res = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'text/plain; charset=UTF-8',
      },
      body: content,
    });

    if (!res.ok) {
      let message = `Erreur lors de la mise à jour (${res.status})`;
      try {
        const err = (await res.json()) as {error?: {message?: string}};
        if (err?.error?.message) message = err.error.message;
      } catch {
        // ignore
      }
      throw new Error(message);
    }

    const updated = (await res.json()) as {id: string; name: string};
    return {id: updated.id, name: updated.name || fileName, action: 'updated'};
  }

  const boundary = `-------avent_drive_${Date.now()}`;
  const metadata = JSON.stringify({
    name: fileName,
    mimeType: 'text/plain',
    parents: [folderId],
  });

  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: text/plain; charset=UTF-8\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const createUrl = `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name`;
  const res = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary="${boundary}"`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    let message = `Erreur lors de l'envoi sur Drive (${res.status})`;
    try {
      const err = (await res.json()) as {error?: {message?: string}};
      if (err?.error?.message) message = err.error.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const created = (await res.json()) as {id: string; name: string};
  return {id: created.id, name: created.name || fileName, action: 'created'};
}
