import {DayState} from '../types/advent';

/**
 * Calcule le jour effectif de décembre autorisé à l'ouverture.
 * - En Mode Aperçu : retourne `simulatedDay` s'il est défini, sinon 24.
 * - En mode date réelle : retourne le jour de décembre (1..24) si nous sommes en décembre,
 *   et 0 avant le 1er décembre (ou hors décembre).
 */
export function getEffectiveDecemberDay(
  previewUnlocked: boolean,
  simulatedDay: number | null,
  now: Date = new Date()
): number {
  if (previewUnlocked) {
    if (simulatedDay !== null && simulatedDay >= 1 && simulatedDay <= 24) {
      return simulatedDay;
    }
    return 24;
  }

  const month = now.getMonth(); // 11 = Décembre
  const dayOfMonth = now.getDate();

  if (month === 11) {
    return Math.min(24, Math.max(0, dayOfMonth));
  }

  return 0;
}

/**
 * Retourne l'état visuel et interactif d'un ornement donné.
 */
export function getDayState(
  day: number,
  effectiveDecemberDay: number,
  openedDays: number[]
): DayState {
  if (day > effectiveDecemberDay) {
    return 'locked';
  }
  if (openedDays.includes(day)) {
    return 'opened';
  }
  return 'available';
}

/**
 * Calcule le nombre de jours calendaires restants avant le `day` décembre.
 */
export function getDaysRemaining(day: number, now: Date = new Date()): number {
  const year = now.getFullYear();
  const todayMidnight = new Date(year, now.getMonth(), now.getDate());
  const targetMidnight = new Date(year, 11, day);

  const diffMs = targetMidnight.getTime() - todayMidnight.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

/**
 * Formate le message de patience affiché lorsqu'on clique sur un ornement verrouillé.
 */
export function formatLockedMessage(
  day: number,
  previewUnlocked: boolean,
  simulatedDay: number | null,
  now: Date = new Date()
): string {
  if (previewUnlocked && simulatedDay !== null) {
    const diff = Math.max(1, day - simulatedDay);
    return `Jour simulé (${simulatedDay} déc.) : encore ${diff} ${
      diff > 1 ? 'jours' : 'jour'
    } avant le ${day} décembre.`;
  }

  const remaining = getDaysRemaining(day, now);
  return `Patience ! Encore ${remaining} ${
    remaining > 1 ? 'jours' : 'jour'
  } avant de découvrir le ${day} décembre.`;
}

/**
 * Retourne un texte court de compte à rebours avant Noël (J-X avant Noël).
 */
export function getChristmasCountdownText(
  effectiveDecemberDay: number,
  previewUnlocked: boolean,
  simulatedDay: number | null,
  now: Date = new Date()
): string {
  if (previewUnlocked && simulatedDay === null) {
    return '24 jours débloqués';
  }
  if (previewUnlocked && simulatedDay !== null) {
    if (simulatedDay >= 24) return 'Veille de Noël !';
    const diff = 25 - simulatedDay;
    return `J-${diff} avant Noël`;
  }

  const month = now.getMonth();
  const date = now.getDate();

  if (month === 11) {
    if (date === 25) return 'Joyeux Noël !';
    if (date > 25) return 'Fêtes de fin d’année';
    if (date === 24) return 'C’est le Réveillon !';
    return `J-${25 - date} avant Noël`;
  }

  const daysUntilChristmas = getDaysRemaining(25, now);
  return `J-${daysUntilChristmas} avant Noël`;
}
