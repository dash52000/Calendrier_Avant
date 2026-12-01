import {
  doc,
  getDocFromServer,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {DayMiniGame, ProfileProgress, ReactionId} from '../types/advent';

const COLLECTION_NAME = 'profile_progress';
const VALID_REACTIONS = new Set<ReactionId>(['heart', 'magic', 'joy', 'star']);

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || 'default';
}

function buildCompositeId(calendarId: string, profileId: string): string {
  return `${sanitizeId(calendarId)}__${sanitizeId(profileId)}`;
}

function sanitizeOpenedDays(days: unknown): number[] {
  if (!Array.isArray(days)) return [];
  const valid = new Set<number>();
  for (const item of days) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 1 && item <= 24) {
      valid.add(item);
    }
  }
  return Array.from(valid).sort((a, b) => a - b).slice(0, 24);
}

function sanitizeVouchers(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const day = Number(k);
    if (Number.isInteger(day) && day >= 1 && day <= 24 && typeof v === 'string') {
      out[String(day)] = v.slice(0, 64);
    }
  }
  return out;
}

function sanitizeReactions(raw: unknown): Record<string, ReactionId> {
  const out: Record<string, ReactionId> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const day = Number(k);
    if (
      Number.isInteger(day) &&
      day >= 1 &&
      day <= 24 &&
      typeof v === 'string' &&
      VALID_REACTIONS.has(v as ReactionId)
    ) {
      out[String(day)] = v as ReactionId;
    }
  }
  return out;
}

function sanitizeNotes(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const day = Number(k);
    if (Number.isInteger(day) && day >= 1 && day <= 24 && typeof v === 'string') {
      const trimmed = v.trim().slice(0, 500);
      if (trimmed) {
        out[String(day)] = trimmed;
      }
    }
  }
  return out;
}

function sanitizeCustomGamesRaw(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const day = Number(k);
    if (Number.isInteger(day) && day >= 1 && day <= 24 && typeof v === 'string') {
      const trimmed = v.trim().slice(0, 6000);
      if (trimmed) {
        out[String(day)] = trimmed;
      }
    }
  }
  return out;
}

function parseCustomGamesMap(raw: Record<string, string>): Record<number, DayMiniGame> {
  const out: Record<number, DayMiniGame> = {};
  for (const [k, v] of Object.entries(raw)) {
    try {
      const parsed = JSON.parse(v) as DayMiniGame;
      if (parsed && typeof parsed.type === 'string') {
        out[Number(k)] = parsed;
      }
    } catch {
      // ignore invalid JSON entry
    }
  }
  return out;
}

function toProfileProgress(data: Record<string, unknown>): ProfileProgress {
  const openedDays = sanitizeOpenedDays(data.openedDays);
  const redeemedVouchersRaw = sanitizeVouchers(data.redeemedVouchers);
  const reactionsRaw = sanitizeReactions(data.reactions);
  const notesRaw = sanitizeNotes(data.notes);
  const customGamesRaw = sanitizeCustomGamesRaw(data.customGames);

  const redeemedVouchers: Record<number, string> = {};
  for (const [k, v] of Object.entries(redeemedVouchersRaw)) {
    redeemedVouchers[Number(k)] = v;
  }

  const reactions: Record<number, ReactionId> = {};
  for (const [k, v] of Object.entries(reactionsRaw)) {
    reactions[Number(k)] = v;
  }

  const notes: Record<number, string> = {};
  for (const [k, v] of Object.entries(notesRaw)) {
    notes[Number(k)] = v;
  }

  const completedGamesRaw = sanitizeVouchers(data.completedGames);
  const completedGames: Record<number, string> = {};
  for (const [k, v] of Object.entries(completedGamesRaw)) {
    completedGames[Number(k)] = v;
  }

  const customGames = parseCustomGamesMap(customGamesRaw);

  return {
    openedDays,
    redeemedVouchers,
    reactions,
    notes,
    completedGames,
    customGames,
  };
}

export function subscribeProfilesProgress(
  calendarId: string,
  profileIds: string[],
  onProgressUpdate: (map: Record<string, ProfileProgress>) => void
): () => void {
  const safeCalendarId = sanitizeId(calendarId);
  const uniqueProfileIds = Array.from(new Set(profileIds.filter(Boolean)));

  if (uniqueProfileIds.length === 0) {
    return () => {};
  }

  const latestMap: Record<string, ProfileProgress> = {};
  const unsubscribes: Array<() => void> = [];

  for (const profileId of uniqueProfileIds) {
    const safeProfileId = sanitizeId(profileId);
    const docId = buildCompositeId(safeCalendarId, safeProfileId);
    const docPath = `${COLLECTION_NAME}/${docId}`;
    const ref = doc(db, COLLECTION_NAME, docId);

    const unsub = onSnapshot(
      ref,
      (docSnap) => {
        if (docSnap.exists()) {
          latestMap[profileId] = toProfileProgress(
            docSnap.data() as Record<string, unknown>
          );
        } else {
          delete latestMap[profileId];
        }
        onProgressUpdate({...latestMap});
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, docPath);
      }
    );

    unsubscribes.push(unsub);
  }

  return () => {
    for (const unsub of unsubscribes) {
      unsub();
    }
  };
}

export async function refreshProfilesProgressFromServer(
  calendarId: string,
  profileIds: string[]
): Promise<Record<string, ProfileProgress>> {
  const safeCalendarId = sanitizeId(calendarId);
  const uniqueProfileIds = Array.from(new Set(profileIds.filter(Boolean)));
  const result: Record<string, ProfileProgress> = {};

  await Promise.all(
    uniqueProfileIds.map(async (profileId) => {
      const safeProfileId = sanitizeId(profileId);
      const docId = buildCompositeId(safeCalendarId, safeProfileId);
      const docPath = `${COLLECTION_NAME}/${docId}`;
      try {
        const snap = await getDocFromServer(doc(db, COLLECTION_NAME, docId));
        if (snap.exists()) {
          result[profileId] = toProfileProgress(
            snap.data() as Record<string, unknown>
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, docPath);
      }
    })
  );

  return result;
}

async function mutateProfileProgress(
  calendarId: string,
  profileId: string,
  mutator: (current: {
    openedDays: number[];
    redeemedVouchers: Record<string, string>;
    reactions: Record<string, ReactionId>;
    notes: Record<string, string>;
    completedGames: Record<string, string>;
    customGames: Record<string, string>;
  }) => {
    openedDays: number[];
    redeemedVouchers: Record<string, string>;
    reactions: Record<string, ReactionId>;
    notes: Record<string, string>;
    completedGames: Record<string, string>;
    customGames: Record<string, string>;
    changedFields: Array<
      | 'openedDays'
      | 'redeemedVouchers'
      | 'reactions'
      | 'notes'
      | 'completedGames'
      | 'customGames'
    >;
  }
): Promise<void> {
  const safeCalendarId = sanitizeId(calendarId);
  const safeProfileId = sanitizeId(profileId);
  const docId = buildCompositeId(safeCalendarId, safeProfileId);
  const docPath = `${COLLECTION_NAME}/${docId}`;
  const ref = doc(db, COLLECTION_NAME, docId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const existingData = snap.exists()
        ? (snap.data() as Record<string, unknown>)
        : {};

      const currentState = {
        openedDays: sanitizeOpenedDays(existingData.openedDays),
        redeemedVouchers: sanitizeVouchers(existingData.redeemedVouchers),
        reactions: sanitizeReactions(existingData.reactions),
        notes: sanitizeNotes(existingData.notes),
        completedGames: sanitizeVouchers(existingData.completedGames),
        customGames: sanitizeCustomGamesRaw(existingData.customGames),
      };

      const nextState = mutator(currentState);

      if (!snap.exists()) {
        tx.set(ref, {
          calendarId: safeCalendarId,
          profileId: safeProfileId,
          openedDays: sanitizeOpenedDays(nextState.openedDays),
          redeemedVouchers: sanitizeVouchers(nextState.redeemedVouchers),
          reactions: sanitizeReactions(nextState.reactions),
          notes: sanitizeNotes(nextState.notes),
          completedGames: sanitizeVouchers(nextState.completedGames),
          customGames: sanitizeCustomGamesRaw(nextState.customGames),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const updatePayload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (nextState.changedFields.includes('openedDays')) {
          updatePayload.openedDays = sanitizeOpenedDays(nextState.openedDays);
        }
        if (nextState.changedFields.includes('redeemedVouchers')) {
          updatePayload.redeemedVouchers = sanitizeVouchers(
            nextState.redeemedVouchers
          );
        }
        if (nextState.changedFields.includes('reactions')) {
          updatePayload.reactions = sanitizeReactions(nextState.reactions);
        }
        if (nextState.changedFields.includes('notes')) {
          updatePayload.notes = sanitizeNotes(nextState.notes);
        }
        if (nextState.changedFields.includes('completedGames')) {
          updatePayload.completedGames = sanitizeVouchers(
            nextState.completedGames
          );
        }
        if (nextState.changedFields.includes('customGames')) {
          updatePayload.customGames = sanitizeCustomGamesRaw(
            nextState.customGames
          );
        }
        tx.update(ref, updatePayload);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function syncOpenDay(
  calendarId: string,
  profileId: string,
  day: number
): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > 24) return;
  await mutateProfileProgress(calendarId, profileId, (curr) => ({
    ...curr,
    openedDays: curr.openedDays.includes(day)
      ? curr.openedDays
      : [...curr.openedDays, day].sort((a, b) => a - b),
    changedFields: ['openedDays'],
  }));
}

export async function syncRedeemVoucher(
  calendarId: string,
  profileId: string,
  day: number,
  isoTimestamp: string
): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > 24) return;
  await mutateProfileProgress(calendarId, profileId, (curr) => ({
    ...curr,
    redeemedVouchers: {
      ...curr.redeemedVouchers,
      [String(day)]: isoTimestamp.slice(0, 64),
    },
    changedFields: ['redeemedVouchers'],
  }));
}

export async function syncReaction(
  calendarId: string,
  profileId: string,
  day: number,
  reaction: ReactionId | null
): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > 24) return;
  await mutateProfileProgress(calendarId, profileId, (curr) => {
    const nextReactions = {...curr.reactions};
    if (reaction === null) {
      delete nextReactions[String(day)];
    } else {
      nextReactions[String(day)] = reaction;
    }
    return {
      ...curr,
      reactions: nextReactions,
      changedFields: ['reactions'],
    };
  });
}

export async function syncNote(
  calendarId: string,
  profileId: string,
  day: number,
  noteText: string
): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > 24) return;
  const trimmed = noteText.trim().slice(0, 500);
  await mutateProfileProgress(calendarId, profileId, (curr) => {
    const nextNotes = {...curr.notes};
    if (!trimmed) {
      delete nextNotes[String(day)];
    } else {
      nextNotes[String(day)] = trimmed;
    }
    return {
      ...curr,
      notes: nextNotes,
      changedFields: ['notes'],
    };
  });
}

export async function syncCompleteMiniGame(
  calendarId: string,
  profileId: string,
  day: number,
  isoTimestamp: string
): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > 24) return;
  await mutateProfileProgress(calendarId, profileId, (curr) => ({
    ...curr,
    completedGames: {
      ...curr.completedGames,
      [String(day)]: isoTimestamp.slice(0, 64),
    },
    changedFields: ['completedGames'],
  }));
}

export async function syncSaveCustomGame(
  calendarId: string,
  profileId: string,
  day: number,
  miniGame: DayMiniGame | null
): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > 24) return;
  await mutateProfileProgress(calendarId, profileId, (curr) => {
    const nextCustomGames = {...curr.customGames};
    if (!miniGame) {
      delete nextCustomGames[String(day)];
    } else {
      nextCustomGames[String(day)] = JSON.stringify(miniGame).slice(0, 6000);
    }
    return {
      ...curr,
      customGames: nextCustomGames,
      changedFields: ['customGames'],
    };
  });
}

export async function syncBatchSaveCustomGames(
  calendarId: string,
  profileId: string,
  updates: Record<number, DayMiniGame | null>
): Promise<void> {
  await mutateProfileProgress(calendarId, profileId, (curr) => {
    const nextCustomGames = {...curr.customGames};
    for (const [dayStr, game] of Object.entries(updates)) {
      const day = Number(dayStr);
      if (!Number.isInteger(day) || day < 1 || day > 24) continue;
      if (!game) {
        delete nextCustomGames[String(day)];
      } else {
        nextCustomGames[String(day)] = JSON.stringify(game).slice(0, 6000);
      }
    }
    return {
      ...curr,
      customGames: nextCustomGames,
      changedFields: ['customGames'],
    };
  });
}

export async function syncResetProfile(
  calendarId: string,
  profileId: string
): Promise<void> {
  await mutateProfileProgress(calendarId, profileId, (curr) => ({
    openedDays: [],
    redeemedVouchers: {},
    reactions: {},
    notes: {},
    completedGames: {},
    customGames: curr.customGames,
    changedFields: [
      'openedDays',
      'redeemedVouchers',
      'reactions',
      'notes',
      'completedGames',
    ],
  }));
}

export async function syncResetCalendar(
  calendarId: string,
  profileIds: string[]
): Promise<void> {
  await Promise.all(
    profileIds.map((id) => syncResetProfile(calendarId, id))
  );
}
