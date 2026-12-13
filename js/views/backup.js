import { h, fmtTs } from '../dom.js';
import { exportAll, importAll, downloadOrShare } from '../exportImport.js';

export function render(root, ctx) {
  const { state, setState, toast, navigate } = ctx;

  const doExport = async () => {
    const now = Date.now();
    const stamp = new Date(now).toISOString().slice(0, 10);
    await downloadOrShare(`volleyball-sicherung-${stamp}.json`, 'application/json', exportAll({ ...state, lastExportAt: now }));
    setState({ ...state, lastExportAt: now });
    toast('Sicherung erstellt.');
  };

  const file = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', onchange: async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const res = importAll(await f.text());
    if (!res.ok) return toast('Import abgelehnt: ' + res.error);
    if (!confirm(`Alle Daten auf diesem Gerät werden ersetzt durch die Sicherung (${res.state.players.length} Spieler:innen, ${res.state.matches.length} Spiele). Fortfahren?`)) return;
    setState(res.state);
    toast('Daten importiert.');
    navigate('#/saison');
  } });

  root.replaceChildren(
    h('h1', {}, 'Sicherung'),
    h('div', { class: state.lastExportAt ? 'card' : 'banner' },
      state.lastExportAt ? `Zuletzt gesichert: ${fmtTs(state.lastExportAt)}` : '⚠ Noch nie gesichert. Die Daten liegen nur in diesem Browser.'),
    h('div', { class: 'card' },
      h('h2', { style: 'margin-top:0' }, 'Alle Daten exportieren'),
      h('p', { class: 'muted' }, 'Speichert Kader, Saisons und Spiele in einer Datei, z. B. in der Cloud oder per Mail. Damit lässt sich alles auf einem anderen Gerät wiederherstellen.'),
      h('button', { class: 'primary', onclick: () => doExport().catch((e) => toast('Fehler: ' + e.message)) }, 'Sicherung erstellen')),
    h('div', { class: 'card' },
      h('h2', { style: 'margin-top:0' }, 'Daten importieren'),
      h('p', { class: 'muted' }, 'Ersetzt alle Daten auf diesem Gerät durch eine Sicherungsdatei.'),
      h('button', { onclick: () => file.click() }, 'Sicherungsdatei wählen…'), file),
    h('p', { class: 'muted' }, 'Berichte für einzelne Spieler:innen findest du in der Spiel-Auswertung und in der Saison-Rangliste (Knöpfe „Bericht (Bild)“ und „CSV“).'));
}
