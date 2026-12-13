import test from 'node:test';
import assert from 'node:assert/strict';
import { stackedBars, lineChart, donut } from '../js/charts.js';

test('stackedBars: SVG mit Legende und Werten', () => {
  const svg = stackedBars([{ label: 'Lena', segments: [{ value: 3, color: '#111', label: 'Angriff' }, { value: 1, color: '#222', label: 'Block' }] }]);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('Angriff') && svg.includes('Block') && svg.includes('Lena'));
});

test('leere Daten → Noch keine Daten', () => {
  assert.ok(stackedBars([]).includes('Noch keine Daten'));
  assert.ok(stackedBars([{ label: 'A', segments: [{ value: 0, color: '#000', label: 'x' }] }]).includes('Noch keine Daten'));
  assert.ok(lineChart([], []).includes('Noch keine Daten'));
  assert.ok(donut([{ label: 'a', value: 0, color: '#000' }]).includes('Noch keine Daten'));
});

test('lineChart und donut: Namen werden maskiert, Legende vorhanden', () => {
  const l = lineChart([{ label: 'Wir <b>', color: '#111', values: [1, 2, 3] }], ['a', 'b', 'c']);
  assert.ok(l.startsWith('<svg') && l.includes('Wir &lt;b&gt;'));
  const d = donut([{ label: 'Eigenfehler', value: 3, color: '#111' }, { label: 'Gegner', value: 1, color: '#222' }]);
  assert.ok(d.includes('Eigenfehler') && d.includes('75%'));
});

test('einzelner Datenpunkt bricht nicht', () => {
  assert.ok(lineChart([{ label: 'A', color: '#111', values: [2] }], ['x']).startsWith('<svg'));
});

import { reportSvg } from '../js/report.js';
test('reportSvg: Name, Kennzahlen, Verlauf in der Saison', () => {
  const player = { id: 'a', name: 'Lena <3', number: 7 };
  const m = { id: 'm', date: '2026-12-13', opponent: 'X', playerIds: ['a'],
    actions: [{ id: '1', kind: 'point', playerId: 'a', type: 'attack' }, { id: '2', kind: 'error', playerId: 'a', type: null }] };
  const svg = reportSvg(player, [m], 'season', 'Saison 1');
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('#7 Lena &lt;3'));
  assert.ok(svg.includes('Verlauf pro Spiel'));
  assert.ok(!reportSvg(player, [m], 'match', 'X').includes('Verlauf pro Spiel'));
});
