import { POINT_TYPES, ERROR_TYPES } from './constants.js';

const zero = (table) => ({ ...Object.fromEntries(Object.keys(table).map((k) => [k, 0])), none: 0 });
const bump = (obj, type) => { obj[type ?? 'none'] += 1; };

export function playerLine(matches, player) {
  const mine = matches.filter((m) => m.playerIds.includes(player.id));
  const pointsByType = zero(POINT_TYPES);
  const errorsByType = zero(ERROR_TYPES);
  let points = 0;
  let errors = 0;
  for (const m of mine) {
    for (const a of m.actions) {
      if (a.playerId !== player.id) continue;
      if (a.kind === 'point') { points += 1; bump(pointsByType, a.type); }
      else if (a.kind === 'error') { errors += 1; bump(errorsByType, a.type); }
    }
  }
  const n = mine.length || 1;
  return {
    playerId: player.id, name: player.name, number: player.number,
    matches: mine.length, points, errors, balance: points - errors,
    pointsByType, errorsByType,
    avgPoints: points / n, avgErrors: errors / n, avgBalance: (points - errors) / n,
  };
}

export function ranking(matches, players, sortKey = 'balance', dir = 'desc') {
  const lines = players
    .filter((p) => matches.some((m) => m.playerIds.includes(p.id)))
    .map((p) => playerLine(matches, p));
  const sign = dir === 'asc' ? 1 : -1;
  return lines.sort((x, y) =>
    sign * (x[sortKey] - y[sortKey]) || y.points - x.points || x.number - y.number);
}

export function teamBreakdown(matches) {
  const t = { ownPoints: 0, giftPoints: 0, ownErrors: 0, oppPoints: 0,
    errorsByType: zero(ERROR_TYPES), pointsByType: zero(POINT_TYPES) };
  for (const m of matches) {
    for (const a of m.actions) {
      if (a.kind === 'point') { t.ownPoints += 1; bump(t.pointsByType, a.type); }
      else if (a.kind === 'error') { t.ownErrors += 1; bump(t.errorsByType, a.type); }
      else if (a.kind === 'oppError') t.giftPoints += 1;
      else if (a.kind === 'oppPoint') t.oppPoints += 1;
    }
  }
  return t;
}

const US = new Set(['point', 'oppError']);
const THEM = new Set(['error', 'oppPoint']);

export function scoreProgression(match) {
  const sets = [];
  let cur = { setNumber: 1, points: [] };
  let us = 0;
  let them = 0;
  for (const a of match.actions) {
    if (US.has(a.kind) || THEM.has(a.kind)) {
      if (US.has(a.kind)) us += 1; else them += 1;
      cur.points.push({ us, them });
    } else if (a.kind === 'endSet' || a.kind === 'endMatch') {
      if (cur.points.length) sets.push(cur);
      cur = { setNumber: cur.setNumber + 1, points: [] };
      us = 0; them = 0;
    }
  }
  if (cur.points.length) sets.push(cur);
  return sets;
}

export function playerTrend(matches, playerId) {
  return matches
    .filter((m) => m.playerIds.includes(playerId))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => {
      const l = playerLine([m], { id: playerId });
      return { matchId: m.id, date: m.date, opponent: m.opponent,
        points: l.points, errors: l.errors, balance: l.balance };
    });
}
