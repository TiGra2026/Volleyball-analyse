import { setTarget, SETS_TO_WIN } from './constants.js';

const US = new Set(['point', 'oppError']);
const THEM = new Set(['error', 'oppPoint']);

/** Gewinner nach Satzregel (Zielpunkte + 2 Punkte Vorsprung) oder null. */
export function isSetWon(us, them, setNumber) {
  const target = setTarget(setNumber);
  if (us >= target && us - them >= 2) return 'us';
  if (them >= target && them - us >= 2) return 'them';
  return null;
}

function leader(us, them) {
  return us > them ? 'us' : them > us ? 'them' : null;
}

export function computeScore(match) {
  const sets = [];
  let setNumber = 1;
  let us = 0;
  let them = 0;
  let matchOver = false;
  const close = () => {
    sets.push({ us, them, winner: leader(us, them), closed: true });
    setNumber += 1;
    us = 0;
    them = 0;
  };
  for (const a of match.actions) {
    if (US.has(a.kind)) us += 1;
    else if (THEM.has(a.kind)) them += 1;
    else if (a.kind === 'endSet') close();
    else if (a.kind === 'endMatch') {
      if (us + them > 0) close();
      matchOver = true;
    }
  }
  const setsWon = {
    us: sets.filter((s) => s.winner === 'us').length,
    them: sets.filter((s) => s.winner === 'them').length,
  };
  if (setsWon.us >= SETS_TO_WIN || setsWon.them >= SETS_TO_WIN) matchOver = true;
  const setWonPending = matchOver ? null : isSetWon(us, them, setNumber);
  return {
    sets,
    current: { setNumber, us, them },
    setsWon,
    setWonPending,
    matchOver,
  };
}
