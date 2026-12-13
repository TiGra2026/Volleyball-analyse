import { h, fmtNum } from '../dom.js';
import { POINT_TYPES, ERROR_TYPES } from '../constants.js';
import { teamBreakdown } from '../stats.js';
import { stackedBars, donut, COLORS } from '../charts.js';

export function rankingTable(lines, { sortKey, dir, onSort, extended = false, onPick, onReport, onCsv }) {
  const col = (key, label, cls = 'num') => h('th', { class: cls, 'aria-sort': sortKey === key ? (dir === 'asc' ? 'ascending' : 'descending') : 'none' },
    h('button', { onclick: () => onSort(key), title: `Nach ${label} sortieren` }, label + (sortKey === key ? (dir === 'asc' ? ' ▲' : ' ▼') : '')));
  const cols = [col('number', 'Nr.', ''), h('th', {}, 'Name'), col('points', 'Punkte'), col('errors', 'Fehler'), col('balance', 'Bilanz')];
  if (extended) cols.push(col('matches', 'Spiele'), col('avgPoints', 'Ø Punkte'), col('avgErrors', 'Ø Fehler'), col('avgBalance', 'Ø Bilanz'));
  cols.push(h('th', {}, ''));
  const bal = (v, f = fmtNum) => h('td', { class: 'num ' + (v > 0 ? 'pos' : v < 0 ? 'neg' : '') }, (v > 0 ? '+' : '') + f(v));
  const rows = lines.map((l, i) => h('tr', {},
    h('td', {}, `#${l.number}`),
    h('td', {}, onPick ? h('button', { class: 'small', style: 'border:none;background:none;text-decoration:underline;padding:0', onclick: () => onPick(l.playerId) }, `${i + 1}. ${l.name}`) : `${i + 1}. ${l.name}`),
    h('td', { class: 'num' }, l.points), h('td', { class: 'num' }, l.errors), bal(l.balance),
    ...(extended ? [h('td', { class: 'num' }, l.matches), h('td', { class: 'num' }, fmtNum(l.avgPoints)), h('td', { class: 'num' }, fmtNum(l.avgErrors)), bal(l.avgBalance)] : []),
    h('td', {}, h('div', { class: 'row end', style: 'flex-wrap:nowrap' },
      h('button', { class: 'small', onclick: () => onReport(l.playerId) }, 'Bericht (Bild)'),
      h('button', { class: 'small', onclick: () => onCsv(l.playerId) }, 'CSV')))));
  return h('div', { class: 'card', style: 'overflow-x:auto' }, h('table', {}, h('thead', {}, h('tr', {}, cols)), h('tbody', {}, rows)));
}

const card = (title, svg) => h('div', { class: 'card' }, h('h3', {}, title), h('div', { html: svg }));

const segs = (obj, table, colors) => [
  ...Object.entries(table).map(([k, label]) => ({ value: obj[k], color: colors[k], label })),
  { value: obj.none, color: colors.none, label: 'ohne Angabe' },
];

export function chartCards(matches, lines) {
  const t = teamBreakdown(matches);
  return [
    card('Punkte pro Spieler:in (nach Art)', stackedBars(lines.map((l) => ({ label: `#${l.number} ${l.name}`, segments: segs(l.pointsByType, POINT_TYPES, COLORS.points) })), { title: 'Punkte pro Spieler' })),
    card('Fehler pro Spieler:in (nach Art)', stackedBars(lines.map((l) => ({ label: `#${l.number} ${l.name}`, segments: segs(l.errorsByType, ERROR_TYPES, COLORS.errors) })), { title: 'Fehler pro Spieler' })),
    card('Eigenfehler der Mannschaft nach Art', donut(segs(t.errorsByType, ERROR_TYPES, COLORS.errors), { title: 'Fehlerarten' })),
    card('Woher kommen die Gegnerpunkte?', donut([
      { label: 'Durch unsere Eigenfehler', value: t.ownErrors, color: COLORS.them },
      { label: 'Punkt Gegner (guter Gegner)', value: t.oppPoints, color: '#1f2937' }], { title: 'Herkunft Gegnerpunkte' })),
    card('Woher kommen unsere Punkte?', donut([
      { label: 'Selbst erspielt', value: t.ownPoints, color: COLORS.us },
      { label: '🎁 Gegnerfehler (geschenkt)', value: t.giftPoints, color: COLORS.gift }], { title: 'Herkunft eigene Punkte' })),
  ];
}
