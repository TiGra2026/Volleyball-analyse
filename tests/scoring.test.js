import test from 'node:test';
import assert from 'node:assert/strict';
import { isSetWon, computeScore } from '../js/scoring.js';

const m = (...kinds) => ({ actions: kinds.map((kind, i) => ({ id: String(i), kind, playerId: null, type: null })) });
const rep = (k, n) => Array(n).fill(k);

test('isSetWon nach Regeln', () => {
  assert.equal(isSetWon(25, 23, 1), 'us');
  assert.equal(isSetWon(25, 24, 1), null);
  assert.equal(isSetWon(27, 25, 1), 'us');
  assert.equal(isSetWon(15, 13, 5), 'us');
  assert.equal(isSetWon(15, 13, 4), null);
  assert.equal(isSetWon(10, 15, 5), 'them');
});

test('25 Punkte → pending, endSet schließt, Satz 2 beginnt', () => {
  let s = computeScore(m(...rep('point', 25)));
  assert.equal(s.setWonPending, 'us');
  assert.equal(s.current.us, 25);
  s = computeScore(m(...rep('point', 25), 'endSet'));
  assert.equal(s.sets[0].closed, true);
  assert.equal(s.sets[0].winner, 'us');
  assert.equal(s.current.setNumber, 2);
  assert.equal(s.current.us, 0);
  assert.deepEqual(s.setsWon, { us: 1, them: 0 });
});

test('oppError zählt für uns, error und oppPoint für Gegner', () => {
  const s = computeScore(m('oppError', 'error', 'oppPoint'));
  assert.equal(s.current.us, 1);
  assert.equal(s.current.them, 2);
});

test('Undo über Satzgrenze öffnet Satz wieder', () => {
  const full = m(...rep('point', 25), 'endSet');
  const undone = { actions: full.actions.slice(0, -1) };
  const s = computeScore(undone);
  assert.equal(s.current.setNumber, 1);
  assert.equal(s.current.us, 25);
  assert.equal(s.setWonPending, 'us');
});

test('drei gewonnene Sätze → matchOver; endMatch beendet früher', () => {
  const set = [...rep('point', 25), 'endSet'];
  assert.equal(computeScore(m(...set, ...set, ...set)).matchOver, true);
  assert.equal(computeScore(m(...set, ...set)).matchOver, false);
  assert.equal(computeScore(m(...set, 'endMatch')).matchOver, true);
});

test('endMatch schließt angefangenen Satz', () => {
  const s = computeScore(m(...rep('point', 5), 'endMatch'));
  assert.equal(s.sets[0].closed, true);
  assert.equal(s.sets[0].us, 5);
  assert.equal(s.matchOver, true);
});

test('Satz 5 geht bis 15', () => {
  const win = [...rep('point', 25), 'endSet'];
  const lose = [...rep('oppPoint', 25), 'endSet'];
  const s = computeScore(m(...win, ...lose, ...win, ...lose, ...rep('point', 15)));
  assert.equal(s.current.setNumber, 5);
  assert.equal(s.setWonPending, 'us');
});
