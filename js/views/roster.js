import { h } from '../dom.js';
import { addPlayer, updatePlayer, addSeason } from '../model.js';

let focusNew = false;

export function render(root, ctx) {
  const { state, setState, toast } = ctx;
  const season = state.seasons.find((s) => s.id === state.activeSeasonId);
  const taken = (num, exceptId) => state.players.some((p) => p.active && p.id !== exceptId && p.number === num);

  const nameIn = h('input', { id: 'newName', placeholder: 'Name', autocomplete: 'off', 'aria-label': 'Name' });
  const numIn = h('input', { type: 'number', inputMode: 'numeric', min: 0, max: 99, placeholder: 'Nr.', style: 'width:90px', 'aria-label': 'Rückennummer' });
  const add = (e) => {
    e.preventDefault();
    const name = nameIn.value.trim();
    const number = Number.parseInt(numIn.value, 10);
    if (!name) return toast('Bitte einen Namen eingeben.');
    if (!Number.isInteger(number) || number < 0) return toast('Bitte eine Rückennummer eingeben.');
    if (taken(number)) return toast(`Nummer ${number} ist schon vergeben.`);
    focusNew = true;
    setState(addPlayer(state, { name, number }));
  };

  const players = [...state.players].sort((a, b) => Number(b.active) - Number(a.active) || a.number - b.number);
  const rows = players.map((p) => h('tr', { class: p.active ? '' : 'muted' },
    h('td', {}, h('input', { type: 'number', inputMode: 'numeric', value: p.number, style: 'width:80px', 'aria-label': `Nummer von ${p.name}`,
      onchange: (e) => {
        const n = Number.parseInt(e.target.value, 10);
        if (!Number.isInteger(n) || n < 0 || (p.active && taken(n, p.id))) { toast('Ungültige oder vergebene Nummer.'); e.target.value = p.number; return; }
        setState(updatePlayer(state, p.id, { number: n }));
      } })),
    h('td', {}, h('input', { value: p.name, 'aria-label': `Name von ${p.number}`, style: 'width:100%',
      onchange: (e) => {
        const name = e.target.value.trim();
        if (!name) { e.target.value = p.name; return; }
        setState(updatePlayer(state, p.id, { name }));
      } })),
    h('td', {}, h('button', { class: 'small', onclick: () => {
      if (!p.active && taken(p.number, p.id)) return toast(`Nummer ${p.number} ist inzwischen vergeben.`);
      setState(updatePlayer(state, p.id, { active: !p.active }));
    } }, p.active ? 'Deaktivieren' : 'Aktivieren'))));

  root.replaceChildren(
    h('h1', {}, 'Kader'),
    h('form', { class: 'card row', onsubmit: add }, numIn, nameIn, h('button', { class: 'primary', type: 'submit' }, 'Hinzufügen')),
    players.length
      ? h('div', { class: 'card' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Nr.'), h('th', {}, 'Name'), h('th', {}, ''))), h('tbody', {}, rows)),
        h('p', { class: 'muted' }, 'Deaktivierte Spieler:innen erscheinen nicht mehr in neuen Spielen, bleiben aber in alten Spielen und der Saison erhalten.'))
      : h('p', { class: 'muted' }, 'Noch keine Spieler:innen. Lege zuerst deinen Kader an.'),
    h('h2', {}, 'Saison'),
    h('div', { class: 'card row' },
      h('span', { class: 'grow' }, 'Aktive Saison: ', h('strong', {}, season?.name ?? '–')),
      h('button', { onclick: () => {
        const name = prompt('Name der neuen Saison', `Saison ${state.seasons.length + 1}`);
        if (name && name.trim()) setState(addSeason(state, name.trim()));
      } }, 'Neue Saison beginnen')));

  if (focusNew) { focusNew = false; root.querySelector('#newName')?.focus(); }
}
