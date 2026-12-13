import { h, today } from '../dom.js';
import { createMatch } from '../model.js';

export function render(root, ctx) {
  const { state, setState, navigate, toast } = ctx;
  const running = state.matches.find((m) => !m.finished);
  const active = state.players.filter((p) => p.active).sort((a, b) => a.number - b.number);

  if (!active.length) {
    root.replaceChildren(h('h1', {}, 'Neues Spiel'), h('p', {}, 'Lege zuerst Spieler:innen im ', h('a', { href: '#/kader' }, 'Kader'), ' an.'));
    return;
  }

  const opp = h('input', { placeholder: 'z. B. TSV Beispiel', autocomplete: 'off', 'aria-label': 'Gegner' });
  const date = h('input', { type: 'date', value: today(), 'aria-label': 'Datum' });
  const home = h('select', { 'aria-label': 'Heim oder Auswärts' },
    h('option', { value: '' }, '–'), h('option', { value: 'home' }, 'Heim'), h('option', { value: 'away' }, 'Auswärts'));
  const checks = active.map((p) => h('input', { type: 'checkbox', checked: true, value: p.id }));
  const boxes = active.map((p, i) => h('label', {}, checks[i], `#${p.number} ${p.name}`));

  const start = (e) => {
    e.preventDefault();
    const opponent = opp.value.trim();
    if (!opponent) return toast('Bitte den Gegner eingeben.');
    const playerIds = checks.filter((c) => c.checked).map((c) => c.value);
    if (!playerIds.length) return toast('Bitte mindestens eine Spielerin oder einen Spieler wählen.');
    const r = createMatch(state, { opponent, date: date.value || today(), home: home.value ? home.value === 'home' : null, playerIds });
    setState(r.state);
    navigate(`#/live/${r.matchId}`);
  };

  root.replaceChildren(
    h('h1', {}, 'Neues Spiel'),
    running && h('div', { class: 'banner' }, 'Es läuft noch ein Spiel gegen ', h('strong', {}, running.opponent), '. ',
      h('a', { href: `#/live/${running.id}` }, 'Weiter erfassen')),
    h('form', { class: 'card', onsubmit: start },
      h('div', { class: 'row' },
        h('label', { class: 'field grow' }, 'Gegner', opp),
        h('label', { class: 'field' }, 'Datum', date),
        h('label', { class: 'field' }, 'Ort', home)),
      h('h2', {}, 'Wer ist dabei?'),
      h('div', { class: 'checks' }, boxes),
      h('div', { class: 'row end', style: 'margin-top:16px' }, h('button', { class: 'primary big', type: 'submit', style: 'min-height:64px;font-size:20px' }, 'Spiel starten'))));
}
