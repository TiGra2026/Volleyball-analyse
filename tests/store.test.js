import test from 'node:test';
import assert from 'node:assert/strict';
import { loadState, saveState, memoryBackend } from '../js/store.js';
import { createState, createMatch, addAction } from '../js/model.js';

test('leeres Backend liefert frischen Zustand', async () => {
  const s = await loadState(memoryBackend());
  assert.equal(s.version, 1);
  assert.equal(s.seasons.length, 1);
});

test('save → load erhält laufendes Spiel mit Aktionen', async () => {
  const b = memoryBackend();
  const r = createMatch(createState(), { opponent: 'X', date: '2026-12-13', playerIds: [] });
  const s = addAction(r.state, r.matchId, { kind: 'oppPoint' });
  await saveState(b, s);
  assert.deepEqual(await loadState(b), s);
});

test('beschädigte Daten → frischer Zustand statt Absturz', async () => {
  const b = memoryBackend();
  await b.set('{kaputt');
  assert.equal((await loadState(b)).version, 1);
});
