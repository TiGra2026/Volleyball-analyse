import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, addPlayer, updatePlayer, createMatch, addAction, undoLast, addSeason,
} from '../js/model.js';

test('createState hat eine aktive Saison und ist leer', () => {
  const s = createState();
  assert.equal(s.version, 1);
  assert.equal(s.seasons.length, 1);
  assert.equal(s.activeSeasonId, s.seasons[0].id);
  assert.deepEqual(s.players, []);
  assert.deepEqual(s.matches, []);
});

test('addAction hängt an, Ursprungszustand bleibt unverändert', () => {
  let s = createState();
  s = addPlayer(s, { name: 'Lena', number: 7 });
  const r = createMatch(s, { opponent: 'X', date: '2026-12-13', playerIds: [s.players[0].id] });
  const before = r.state;
  const after = addAction(before, r.matchId, { kind: 'point', playerId: s.players[0].id });
  assert.equal(after.matches[0].actions.length, 1);
  assert.equal(before.matches[0].actions.length, 0);
});

test('undoLast entfernt letzte Aktion, leer bleibt leer', () => {
  let s = createState();
  const r = createMatch(s, { opponent: 'X', date: '2026-12-13', playerIds: [] });
  s = addAction(r.state, r.matchId, { kind: 'oppPoint' });
  s = undoLast(s, r.matchId);
  assert.equal(s.matches[0].actions.length, 0);
  s = undoLast(s, r.matchId);
  assert.equal(s.matches[0].actions.length, 0);
});

test('unbekannte Art wirft, null ist erlaubt', () => {
  const r = createMatch(createState(), { opponent: 'X', date: '2026-12-13', playerIds: [] });
  assert.throws(() => addAction(r.state, r.matchId, { kind: 'point', type: 'foo' }));
  assert.throws(() => addAction(r.state, r.matchId, { kind: 'error', type: 'block' }));
  assert.doesNotThrow(() => addAction(r.state, r.matchId, { kind: 'point', type: null }));
});

test('deaktivierte Spieler bleiben im Zustand', () => {
  let s = addPlayer(createState(), { name: 'Tom', number: 5 });
  s = updatePlayer(s, s.players[0].id, { active: false });
  assert.equal(s.players.length, 1);
  assert.equal(s.players[0].active, false);
});

test('createMatch nutzt aktive Saison; neue Saison wird aktiv', () => {
  let s = addSeason(createState(), 'Saison 2');
  const r = createMatch(s, { opponent: 'X', date: '2026-12-13', playerIds: [] });
  assert.equal(r.state.matches[0].seasonId, s.activeSeasonId);
  assert.equal(s.seasons.length, 2);
});

import { deleteMatch } from '../js/model.js';
test('deleteMatch entfernt nur das gewählte Spiel', () => {
  let s = createState();
  const a = createMatch(s, { opponent: 'A', date: '2026-01-01', playerIds: [] });
  const b = createMatch(a.state, { opponent: 'B', date: '2026-01-02', playerIds: [] });
  const after = deleteMatch(b.state, a.matchId);
  assert.deepEqual(after.matches.map((m) => m.opponent), ['B']);
});
