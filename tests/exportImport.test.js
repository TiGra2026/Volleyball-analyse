import test from 'node:test';
import assert from 'node:assert/strict';
import { exportAll, importAll, playerCsv } from '../js/exportImport.js';
import { createState, addPlayer, createMatch, addAction } from '../js/model.js';

function sample() {
  let s = addPlayer(createState(), { name: 'Lena', number: 7 });
  const r = createMatch(s, { opponent: 'Müller, "Die Netten"', date: '2026-12-13', playerIds: [s.players[0].id] });
  s = addAction(r.state, r.matchId, { kind: 'point', playerId: s.players[0].id, type: 'attack' });
  return s;
}

test('Export → Import ergibt gleichen Zustand', () => {
  const s = sample();
  const r = importAll(exportAll(s));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, s);
});

test('ungültige Dateien werden abgelehnt', () => {
  assert.equal(importAll('kein json').ok, false);
  assert.equal(importAll(JSON.stringify({ app: 'andere', version: 1, data: {} })).ok, false);
  const bad = JSON.parse(exportAll(sample())); bad.version = 99;
  const r = importAll(JSON.stringify(bad));
  assert.equal(r.ok, false);
  assert.match(r.error, /Version/);
  const noPlayers = JSON.parse(exportAll(sample())); delete noPlayers.data.players;
  assert.equal(importAll(JSON.stringify(noPlayers)).ok, false);
});

test('CSV: BOM, Semikolon, Maskierung', () => {
  const s = sample();
  const csv = playerCsv(s.matches, s.players[0]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.ok(csv.includes('"Müller, ""Die Netten"""'));
  const header = csv.slice(1).split('\n')[0];
  assert.ok(header.startsWith('Datum;Gegner;Punkte;Fehler;Bilanz;'));
});
