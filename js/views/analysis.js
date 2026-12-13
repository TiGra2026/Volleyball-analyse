import { h, fmtDate } from '../dom.js';
import { ranking, scoreProgression } from '../stats.js';
import { computeScore } from '../scoring.js';
import { lineChart, COLORS } from '../charts.js';
import { sharePlayerReport, sharePlayerCsv } from '../report.js';
import { rankingTable, chartCards } from './shared.js';

let sortKey = 'balance';
let dir = 'desc';

export function render(root, ctx) {
  const { state, rerender, toast } = ctx;
  const match = state.matches.find((m) => m.id === ctx.params[0]);
  if (!match) { root.replaceChildren(h('p', {}, 'Spiel nicht gefunden. '), h('a', { href: '#/saison' }, 'Zur Saison')); return; }

  const lines = ranking([match], state.players, sortKey, dir);
  const score = computeScore(match);
  const lastT = match.actions.at(-1)?.t ?? 0;
  const stale = !state.lastExportAt || state.lastExportAt < lastT;
  const subtitle = `gegen ${match.opponent}, ${fmtDate(match.date)}`;
  const playerOf = (id) => state.players.find((p) => p.id === id);
  const onSort = (key) => { if (key === sortKey) dir = dir === 'asc' ? 'desc' : 'asc'; else { sortKey = key; dir = key === 'errors' || key === 'number' ? 'asc' : 'desc'; } rerender(); };
  const guard = (fn) => () => fn().catch((e) => toast('Fehler: ' + e.message));

  const progress = scoreProgression(match).map((s) => h('div', { class: 'card' }, h('h3', {}, `Spielstandsverlauf Satz ${s.setNumber}`),
    h('div', { html: lineChart([
      { label: 'Wir', color: COLORS.us, values: [0, ...s.points.map((p) => p.us)] },
      { label: 'Gegner', color: COLORS.them, values: [0, ...s.points.map((p) => p.them)] },
    ], ['Start', ...s.points.map((_, i) => String(i + 1))], { title: `Verlauf Satz ${s.setNumber}` }) })));

  root.replaceChildren(
    h('div', { class: 'row' }, h('h1', { class: 'grow', style: 'margin:0' }, `Auswertung: ${match.opponent}`),
      h('a', { class: 'btn', href: `#/aktionen/${match.id}` }, 'Aktionsliste / Korrigieren')),
    h('p', { class: 'muted' }, `${fmtDate(match.date)}${match.home == null ? '' : match.home ? ' · Heim' : ' · Auswärts'} · Sätze ${score.setsWon.us} : ${score.setsWon.them}`
      + (score.sets.length ? ` (${score.sets.map((s) => `${s.us}:${s.them}`).join(', ')})` : '')
      + (match.finished ? '' : ' · läuft noch')),
    stale && h('div', { class: 'banner' }, '💾 Dieses Spiel ist noch nicht gesichert. ', h('a', { href: '#/sicherung' }, 'Jetzt Daten sichern')),
    h('h2', {}, 'Rangliste'),
    rankingTable(lines, { sortKey, dir, onSort,
      onReport: (id) => guard(() => sharePlayerReport(playerOf(id), [match], 'match', subtitle))(),
      onCsv: (id) => guard(() => sharePlayerCsv(playerOf(id), [match], match.date))() }),
    h('h2', {}, 'Grafiken'),
    h('div', { class: 'charts' }, chartCards([match], lines), progress));
}
