import test from 'node:test';
import assert from 'node:assert/strict';
import { playerLine, ranking, teamBreakdown, scoreProgression, playerTrend } from '../js/stats.js';

const A = { id: 'a', name: 'Anna', number: 3, active: true };
const B = { id: 'b', name: 'Ben', number: 5, active: true };
const C = { id: 'c', name: 'Cem', number: 9, active: false };
let n = 0;
const act = (kind, playerId = null, type = null) => ({ id: String(n++), t: n, kind, playerId, type });
const m1 = {
  id: 'm1', date: '2026-01-01', opponent: 'X', playerIds: ['a', 'b', 'c'],
  actions: [
    act('point', 'a', 'attack'), act('point', 'a'), act('point', 'a', 'block'),
    act('error', 'a', 'serve'), act('error', 'b', 'reception'), act('error', 'b'),
    act('point', 'b', 'ace'), act('oppError'), act('oppPoint'),
  ],
};
const m2 = { id: 'm2', date: '2026-01-08', opponent: 'Y', playerIds: ['a'], actions: [act('point', 'a', 'attack'), act('error', 'a', 'other')] };

test('playerLine: Summen, Arten, Bilanz', () => {
  const l = playerLine([m1], A);
  assert.equal(l.points, 3);
  assert.equal(l.errors, 1);
  assert.equal(l.balance, 2);
  assert.deepEqual(l.pointsByType, { attack: 1, block: 1, ace: 0, none: 1 });
  assert.deepEqual(l.errorsByType, { attack: 0, serve: 1, reception: 0, other: 0, none: 0 });
});

test('ranking: Spieler ohne Aktion mit 0, nicht beteiligte fehlen, inaktive sichtbar', () => {
  const r = ranking([m1], [A, B, C]);
  assert.deepEqual(r.map((x) => x.playerId), ['a', 'c', 'b']);
  assert.equal(r[1].points, 0);
  const r2 = ranking([m2], [A, B, C]);
  assert.deepEqual(r2.map((x) => x.playerId), ['a']);
});

test('Durchschnitt nur über Spiele mit Teilnahme', () => {
  const l = playerLine([m1, m2], A);
  assert.equal(l.matches, 2);
  assert.equal(l.points, 4);
  assert.equal(l.avgPoints, 2);
  const lb = playerLine([m1, m2], B);
  assert.equal(lb.matches, 1);
  assert.equal(lb.avgPoints, 1);
});

test('Sortierung nach Fehlern aufsteigend, Gleichstand nach Punkten, dann Nummer', () => {
  const r = ranking([m1], [A, B, C], 'errors', 'asc');
  assert.deepEqual(r.map((x) => x.playerId), ['c', 'a', 'b']);
  const r2 = ranking([{ ...m1, actions: [] }], [B, A, C], 'balance', 'desc');
  assert.deepEqual(r2.map((x) => x.playerId), ['a', 'b', 'c']);
});

test('teamBreakdown', () => {
  const t = teamBreakdown([m1]);
  assert.equal(t.giftPoints, 1);
  assert.equal(t.oppPoints, 1);
  assert.equal(t.ownPoints, 4);
  assert.equal(t.ownErrors, 3);
  assert.equal(t.errorsByType.serve, 1);
  assert.equal(t.pointsByType.ace, 1);
});

test('scoreProgression und playerTrend', () => {
  const p = scoreProgression(m1);
  assert.equal(p.length, 1);
  assert.equal(p[0].points.length, 9);
  assert.deepEqual(p[0].points.at(-1), { us: 5, them: 4 });
  const t = playerTrend([m2, m1], 'a');
  assert.deepEqual(t.map((x) => x.matchId), ['m1', 'm2']);
  assert.equal(t[0].balance, 2);
  assert.deepEqual(playerTrend([m2], 'b'), []);
});
