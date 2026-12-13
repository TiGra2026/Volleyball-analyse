import { h } from '../dom.js';
import { POINT_TYPES, ERROR_TYPES } from '../constants.js';
import { updateAction, deleteAction } from '../model.js';

const LABEL = { point: 'Punkt', error: 'Fehler', oppPoint: 'Punkt Gegner', oppError: '🎁 Gegnerfehler', endSet: 'Satz beendet', endMatch: 'Spiel beendet' };
const US = new Set(['point', 'oppError']);
const THEM = new Set(['error', 'oppPoint']);

export function render(root, ctx) {
  const { state, setState } = ctx;
  const match = state.matches.find((m) => m.id === ctx.params[0]);
  if (!match) { root.replaceChildren(h('p', {}, 'Spiel nicht gefunden.')); return; }
  const back = match.finished ? `#/auswertung/${match.id}` : `#/live/${match.id}`;

  let us = 0; let them = 0; let setNo = 1;
  const rows = match.actions.map((a) => {
    const setLabel = `Satz ${setNo}`;
    if (US.has(a.kind)) us += 1; else if (THEM.has(a.kind)) them += 1;
    const stand = `${us}:${them}`;
    if (a.kind === 'endSet' || a.kind === 'endMatch') { setNo += 1; us = 0; them = 0; }
    const isPE = a.kind === 'point' || a.kind === 'error';
    const types = a.kind === 'point' ? POINT_TYPES : ERROR_TYPES;
    return h('tr', {},
      h('td', {}, setLabel), h('td', { class: 'num' }, a.kind === 'endSet' || a.kind === 'endMatch' ? '' : stand),
      h('td', {}, LABEL[a.kind]),
      h('td', {}, isPE && h('select', { 'aria-label': 'Spieler:in', onchange: (e) => setState(updateAction(state, match.id, a.id, { playerId: e.target.value })) },
        ...match.playerIds.map((id) => state.players.find((p) => p.id === id)).filter(Boolean).sort((x, y) => x.number - y.number)
          .map((p) => h('option', { value: p.id, selected: p.id === a.playerId }, `#${p.number} ${p.name}`)))),
      h('td', {}, isPE && h('select', { 'aria-label': 'Art', onchange: (e) => setState(updateAction(state, match.id, a.id, { type: e.target.value || null })) },
        h('option', { value: '' }, 'ohne Angabe'),
        ...Object.entries(types).map(([k, l]) => h('option', { value: k, selected: a.type === k }, l)))),
      h('td', {}, h('button', { class: 'small danger', 'aria-label': 'Aktion löschen', onclick: () => setState(deleteAction(state, match.id, a.id)) }, 'Löschen')));
  });

  root.replaceChildren(
    h('div', { class: 'row' }, h('a', { class: 'btn', href: back }, '← Zurück'), h('h1', { style: 'margin:0' }, `Aktionsliste · ${match.opponent}`)),
    match.actions.length
      ? h('div', { class: 'card' }, h('table', { class: 'alist' },
        h('thead', {}, h('tr', {}, ...['Satz', 'Stand', 'Aktion', 'Spieler:in', 'Art', ''].map((t) => h('th', {}, t)))), h('tbody', {}, rows)))
      : h('p', { class: 'muted' }, 'Noch keine Aktionen erfasst.'));
}
