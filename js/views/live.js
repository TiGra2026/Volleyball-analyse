import { h } from '../dom.js';
import { POINT_TYPES, ERROR_TYPES } from '../constants.js';
import { addAction, undoLast, updateAction, finishMatch } from '../model.js';
import { computeScore } from '../scoring.js';

const BAR_MS = 5000;
let currentMatch = null;
let selected = null;
let bar = null; // { actionId, kind, until }
let dismissedAt = -1;
let menuOpen = false;
let timer = null;

export function render(root, ctx) {
  const { state, setState, navigate, rerender } = ctx;
  const match = state.matches.find((m) => m.id === ctx.params[0]);
  if (!match) {
    root.replaceChildren(h('p', {}, 'Spiel nicht gefunden. '), h('a', { href: '#/saison' }, 'Zur Übersicht'));
    return;
  }
  if (match.finished) { navigate(`#/auswertung/${match.id}`); return; }
  if (currentMatch !== match.id) { currentMatch = match.id; selected = null; bar = null; dismissedAt = -1; menuOpen = false; }

  const score = computeScore(match);
  const players = match.playerIds.map((id) => state.players.find((p) => p.id === id)).filter(Boolean).sort((a, b) => a.number - b.number);
  const last = match.actions.at(-1);
  const barVisible = bar && Date.now() < bar.until && last?.id === bar.actionId;
  clearTimeout(timer);
  if (barVisible) timer = setTimeout(rerender, bar.until - Date.now() + 30);

  const counts = (pid) => {
    let p = 0; let e = 0;
    for (const a of match.actions) if (a.playerId === pid) { if (a.kind === 'point') p += 1; else if (a.kind === 'error') e += 1; }
    return { p, e };
  };

  const act = (kind, playerId = null) => {
    const next = addAction(state, match.id, { kind, playerId });
    const id = next.matches.find((m) => m.id === match.id).actions.at(-1).id;
    bar = kind === 'point' || kind === 'error' ? { actionId: id, kind, until: Date.now() + BAR_MS } : null;
    selected = null;
    setState(next);
  };

  const finish = (s) => { setState(finishMatch(s, match.id)); navigate(`#/auswertung/${match.id}`); };

  const endSetNow = () => {
    let next = addAction(state, match.id, { kind: 'endSet' });
    const over = computeScore(next.matches.find((m) => m.id === match.id)).matchOver;
    bar = null; selected = null;
    if (over) finish(next); else setState(next);
  };

  const tiles = players.map((p) => {
    const c = counts(p.id);
    return h('button', { class: 'tile' + (selected === p.id ? ' sel' : ''), 'aria-pressed': selected === p.id,
      onclick: () => { selected = selected === p.id ? null : p.id; rerender(); } },
      h('span', { class: 'nr' }, `#${p.number}`), h('span', { class: 'nm' }, p.name), h('span', { class: 'cnt' }, `${c.p} P · ${c.e} F`));
  });

  const typeButtons = barVisible
    ? [h('span', { class: 'muted' }, bar.kind === 'point' ? 'Art des Punkts (optional):' : 'Art des Fehlers (optional):'),
      ...Object.entries(bar.kind === 'point' ? POINT_TYPES : ERROR_TYPES).map(([k, label]) =>
        h('button', { onclick: () => { const id = bar.actionId; bar = null; setState(updateAction(state, match.id, id, { type: k })); } }, label))]
    : [];

  const selP = players.find((p) => p.id === selected);
  const { current, setsWon } = score;

  const overlays = [];
  if (score.setWonPending && dismissedAt !== match.actions.length) {
    const winsMatch = score.setWonPending === 'us' ? setsWon.us === 2 : setsWon.them === 2;
    overlays.push(h('div', { class: 'overlay' }, h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
      h('h2', {}, `Satz ${current.setNumber}: ${current.us} : ${current.them}`),
      h('p', {}, score.setWonPending === 'us' ? 'Der Satz geht an euch.' : 'Der Satz geht an den Gegner.'),
      h('button', { class: 'primary big', onclick: endSetNow }, winsMatch ? 'Spiel beenden' : 'Satz beenden'),
      h('button', { onclick: () => { dismissedAt = match.actions.length; rerender(); } }, 'Weiter spielen'))));
  }
  if (menuOpen) {
    overlays.push(h('div', { class: 'overlay', onclick: (e) => { if (e.target === e.currentTarget) { menuOpen = false; rerender(); } } },
      h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
        h('h2', {}, 'Menü'),
        h('button', { disabled: current.us + current.them === 0, onclick: () => { menuOpen = false; if (confirm(`Satz ${current.setNumber} beenden (${current.us}:${current.them})?`)) endSetNow(); else rerender(); } }, 'Satz beenden'),
        h('button', { onclick: () => { menuOpen = false; navigate(`#/aktionen/${match.id}`); } }, 'Aktionsliste / Korrigieren'),
        h('button', { class: 'danger', onclick: () => {
          menuOpen = false;
          if (!confirm('Spiel jetzt beenden und auswerten?')) { rerender(); return; }
          finish(addAction(state, match.id, { kind: 'endMatch' }));
        } }, 'Spiel beenden'),
        h('button', { onclick: () => { menuOpen = false; rerender(); } }, 'Schließen'))));
  }

  root.replaceChildren(
    h('div', { class: 'scorebar' },
      h('div', {}, h('div', { class: 'side' }, `SATZ ${current.setNumber}`),
        h('div', { class: 'score', 'aria-label': `Stand ${current.us} zu ${current.them}` }, `${current.us} : ${current.them}`),
        h('div', { class: 'side' }, 'WIR : GEGNER')),
      h('div', { class: 'meta' }, h('div', {}, `gegen ${match.opponent}`), h('div', {}, `Sätze ${setsWon.us} : ${setsWon.them}`)),
      h('button', { onclick: () => {
        if (!match.actions.length) return;
        setState(undoLast(state, match.id));
      }, disabled: !match.actions.length }, '↶ Rückgängig'),
      h('button', { onclick: () => { menuOpen = true; rerender(); }, 'aria-label': 'Menü' }, '⋯ Menü')),
    h('div', { class: 'tiles' }, tiles),
    h('div', { class: 'typebar' }, typeButtons),
    h('div', { class: 'pair' },
      h('button', { class: 'big pt', disabled: !selP, onclick: () => act('point', selected) }, selP ? `+ Punkt (#${selP.number})` : '+ Punkt'),
      h('button', { class: 'big er', disabled: !selP, onclick: () => act('error', selected) }, selP ? `– Fehler (#${selP.number})` : '– Fehler')),
    h('div', { class: 'pair' },
      h('button', { class: 'big gift', onclick: () => act('oppError') }, '🎁 Gegnerfehler'),
      h('button', { class: 'big opp', onclick: () => act('oppPoint') }, 'Punkt Gegner')),
    !selP && h('p', { class: 'muted' }, 'Tippe zuerst auf eine Spielerin oder einen Spieler.'),
    ...overlays);
}
