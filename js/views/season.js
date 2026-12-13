import { h, fmtDate } from '../dom.js';
import { ranking, playerTrend, playerLine } from '../stats.js';
import { computeScore } from '../scoring.js';
import { deleteMatch } from '../model.js';
import { lineChart, donut, COLORS } from '../charts.js';
import { POINT_TYPES, ERROR_TYPES } from '../constants.js';
import { sharePlayerReport, sharePlayerCsv } from '../report.js';
import { rankingTable, chartCards } from './shared.js';

let sortKey = 'balance';
let dir = 'desc';
let seasonSel = null;
let detailId = null;

export function render(root, ctx) {
  const { state, setState, rerender, toast } = ctx;
  if (!seasonSel || !state.seasons.some((s) => s.id === seasonSel)) seasonSel = state.activeSeasonId;
  const season = state.seasons.find((s) => s.id === seasonSel);
  const matches = state.matches.filter((m) => m.seasonId === seasonSel).sort((a, b) => a.date.localeCompare(b.date));
  const lines = ranking(matches, state.players, sortKey, dir);
  const playerOf = (id) => state.players.find((p) => p.id === id);
  const onSort = (key) => { if (key === sortKey) dir = dir === 'asc' ? 'desc' : 'asc'; else { sortKey = key; dir = key === 'errors' || key === 'avgErrors' || key === 'number' ? 'asc' : 'desc'; } rerender(); };
  const guard = (fn) => () => fn().catch((e) => toast('Fehler: ' + e.message));
  const subtitle = season.name;

  const matchRows = matches.map((m) => {
    const sc = computeScore(m);
    return h('tr', {},
      h('td', {}, fmtDate(m.date)), h('td', {}, m.opponent),
      h('td', {}, `${sc.setsWon.us} : ${sc.setsWon.them}`, h('span', { class: 'muted' }, sc.sets.length ? ` (${sc.sets.map((s) => `${s.us}:${s.them}`).join(', ')})` : '')),
      h('td', {}, h('div', { class: 'row end', style: 'flex-wrap:nowrap' },
        h('a', { class: 'btn small', href: m.finished ? `#/auswertung/${m.id}` : `#/live/${m.id}` }, m.finished ? 'Auswertung' : 'Weiter erfassen'),
        h('button', { class: 'small danger', onclick: () => { if (confirm(`Spiel gegen ${m.opponent} (${fmtDate(m.date)}) wirklich löschen?`)) setState(deleteMatch(state, m.id)); } }, 'Löschen'))));
  });

  let detail = null;
  const dp = detailId && playerOf(detailId);
  const trend = dp ? playerTrend(matches, dp.id) : [];
  if (dp && trend.length) {
    const l = playerLine(matches, dp);
    const parts = (obj, table, colors) => [...Object.entries(table).map(([k, label]) => ({ label, value: obj[k], color: colors[k] })), { label: 'ohne Angabe', value: obj.none, color: colors.none }];
    detail = h('div', {},
      h('h2', {}, `Verlauf: #${dp.number} ${dp.name}`),
      h('div', { class: 'charts' },
        h('div', { class: 'card' }, h('h3', {}, 'Punkte, Fehler und Bilanz pro Spiel'), h('div', { html: lineChart([
          { label: 'Punkte', color: '#15803d', values: trend.map((t) => t.points) },
          { label: 'Fehler', color: COLORS.them, values: trend.map((t) => t.errors) },
          { label: 'Bilanz', color: COLORS.us, values: trend.map((t) => t.balance) }],
        trend.map((t) => fmtDate(t.date).slice(0, 5)), { title: 'Verlauf' }) })),
        h('div', { class: 'card' }, h('h3', {}, 'Punkte nach Art'), h('div', { html: donut(parts(l.pointsByType, POINT_TYPES, COLORS.points)) })),
        h('div', { class: 'card' }, h('h3', {}, 'Fehler nach Art'), h('div', { html: donut(parts(l.errorsByType, ERROR_TYPES, COLORS.errors)) }))));
  }

  root.replaceChildren(
    h('div', { class: 'row' }, h('h1', { class: 'grow', style: 'margin:0' }, 'Saison'),
      h('label', { class: 'field' }, 'Saison wählen', h('select', { onchange: (e) => { seasonSel = e.target.value; detailId = null; rerender(); } },
        ...state.seasons.map((s) => h('option', { value: s.id, selected: s.id === seasonSel }, s.name))))),
    !matches.length
      ? h('p', { class: 'muted' }, 'In dieser Saison gibt es noch keine Spiele. ', h('a', { href: '#/spiel/neu' }, 'Neues Spiel starten'))
      : h('div', {}, [
        h('h2', {}, `Spiele (${matches.length})`),
        h('div', { class: 'card', style: 'overflow-x:auto' }, h('table', {}, h('thead', {}, h('tr', {}, ['Datum', 'Gegner', 'Sätze', ''].map((t) => h('th', {}, t)))), h('tbody', {}, matchRows))),
        h('h2', {}, 'Saison-Rangliste'),
        rankingTable(lines, { sortKey, dir, onSort, extended: true, onPick: (id) => { detailId = id; rerender(); },
          onReport: (id) => guard(() => sharePlayerReport(playerOf(id), matches, 'season', subtitle))(),
          onCsv: (id) => guard(() => sharePlayerCsv(playerOf(id), matches, subtitle))() }),
        h('p', { class: 'muted' }, 'Tipp: Auf einen Namen tippen zeigt den Verlauf über alle Spiele.'),
        detail,
        h('h2', {}, 'Grafiken Saison'),
        h('div', { class: 'charts' }, chartCards(matches, lines))]));
}
