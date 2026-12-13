import { POINT_TYPES, ERROR_TYPES, KINDS } from './constants.js';

const uid = () => crypto.randomUUID();

export function createState() {
  const id = uid();
  return {
    version: 1,
    seasons: [{ id, name: 'Saison 1', createdAt: Date.now() }],
    activeSeasonId: id,
    players: [],
    matches: [],
    lastExportAt: null,
  };
}

export function addSeason(state, name) {
  const id = uid();
  return {
    ...state,
    seasons: [...state.seasons, { id, name, createdAt: Date.now() }],
    activeSeasonId: id,
  };
}

export function addPlayer(state, { name, number }) {
  return { ...state, players: [...state.players, { id: uid(), name, number, active: true }] };
}

export function updatePlayer(state, id, patch) {
  return { ...state, players: state.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) };
}

export function createMatch(state, { opponent, date, home = null, playerIds }) {
  const matchId = uid();
  const match = {
    id: matchId,
    seasonId: state.activeSeasonId,
    opponent,
    date,
    home,
    playerIds: [...playerIds],
    actions: [],
    finished: false,
  };
  return { state: { ...state, matches: [...state.matches, match] }, matchId };
}

function mapMatch(state, matchId, fn) {
  let found = false;
  const matches = state.matches.map((m) => {
    if (m.id !== matchId) return m;
    found = true;
    return fn(m);
  });
  if (!found) throw new Error('Spiel nicht gefunden');
  return { ...state, matches };
}

function checkType(kind, type) {
  if (type == null) return;
  const table = kind === 'point' ? POINT_TYPES : kind === 'error' ? ERROR_TYPES : null;
  if (!table || !(type in table)) throw new Error(`Ungültige Art "${type}" für ${kind}`);
}

export function addAction(state, matchId, { kind, playerId = null, type = null }) {
  if (!KINDS.includes(kind)) throw new Error(`Unbekannte Aktion "${kind}"`);
  checkType(kind, type);
  const action = { id: uid(), t: Date.now(), kind, playerId, type };
  return mapMatch(state, matchId, (m) => ({ ...m, actions: [...m.actions, action] }));
}

export function undoLast(state, matchId) {
  return mapMatch(state, matchId, (m) => (m.actions.length ? { ...m, actions: m.actions.slice(0, -1) } : m));
}

export function updateAction(state, matchId, actionId, patch) {
  return mapMatch(state, matchId, (m) => ({
    ...m,
    actions: m.actions.map((a) => {
      if (a.id !== actionId) return a;
      const next = { ...a, ...patch };
      checkType(next.kind, next.type);
      return next;
    }),
  }));
}

export function deleteAction(state, matchId, actionId) {
  return mapMatch(state, matchId, (m) => ({ ...m, actions: m.actions.filter((a) => a.id !== actionId) }));
}

export function finishMatch(state, matchId) {
  return mapMatch(state, matchId, (m) => ({ ...m, finished: true }));
}

export function deleteMatch(state, matchId) {
  return { ...state, matches: state.matches.filter((m) => m.id !== matchId) };
}
