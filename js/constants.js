export const POINT_TYPES = { attack: 'Angriff', block: 'Block', ace: 'Aufschlag-Ass' };
export const ERROR_TYPES = { attack: 'Angriff', serve: 'Aufschlag', reception: 'Annahme', other: 'Sonstige' };
export const KINDS = ['point', 'error', 'oppPoint', 'oppError', 'endSet', 'endMatch'];
export const SETS_TO_WIN = 3;

/** Punkte, die ein Satz braucht: Sätze 1–4 bis 25, Satz 5 bis 15. */
export function setTarget(setNumber) {
  return setNumber >= 5 ? 15 : 25;
}
