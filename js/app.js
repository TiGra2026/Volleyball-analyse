import { loadState, saveState, idbBackend, memoryBackend } from './store.js';
import { h } from './dom.js';
import * as roster from './views/roster.js';
import * as matchSetup from './views/matchSetup.js';
import * as live from './views/live.js';
import * as actions from './views/actions.js';
import * as analysis from './views/analysis.js';
import * as season from './views/season.js';
import * as backup from './views/backup.js';

const routes = [
  [/^#\/kader$/, roster],
  [/^#\/spiel\/neu$/, matchSetup],
  [/^#\/live\/([^/]+)$/, live],
  [/^#\/aktionen\/([^/]+)$/, actions],
  [/^#\/auswertung\/([^/]+)$/, analysis],
  [/^#\/saison$/, season],
  [/^#\/sicherung$/, backup],
];

let backend;
let state;
let toastTimer;
const root = document.getElementById('app');
const nav = document.getElementById('nav');

export const navigate = (hash) => {
  if (location.hash === hash) render(); else location.hash = hash;
};

function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function setState(next) {
  state = next;
  saveState(backend, state).catch(() => toast('⚠ Speichern fehlgeschlagen – bitte Daten sichern!'));
  render();
}

function runningMatch() {
  return state.matches.find((m) => !m.finished);
}

function defaultRoute() {
  const run = runningMatch();
  if (run) return `#/live/${run.id}`;
  if (!state.players.length) return '#/kader';
  return state.matches.length ? '#/saison' : '#/spiel/neu';
}

function renderNav(route) {
  const run = runningMatch();
  const items = [
    run && ['#/live/' + run.id, '▶ Laufendes Spiel'],
    ['#/spiel/neu', 'Neues Spiel'],
    ['#/saison', 'Saison'],
    ['#/kader', 'Kader'],
    ['#/sicherung', 'Sicherung'],
  ].filter(Boolean);
  nav.replaceChildren(...items.map(([href, label]) =>
    h('a', { href, class: route === href ? 'active' : '' }, label)));
}

function render() {
  if (!state) return;
  if (!location.hash || location.hash === '#') { location.replace(defaultRoute()); return; }
  const hash = location.hash;
  const found = routes.map(([re, view]) => [hash.match(re), view]).find(([m]) => m);
  const isLive = !!found && found[1] === live;
  document.body.classList.toggle('live', isLive);
  renderNav(hash);
  if (!found) { location.replace(defaultRoute()); return; }
  const [m, view] = found;
  const scroll = window.scrollY;
  view.render(root, { state, setState, navigate, toast, rerender: render, params: m.slice(1) });
  window.scrollTo(0, scroll);
}

async function start() {
  try { backend = idbBackend(); await backend.get(); } catch { backend = memoryBackend(); }
  state = await loadState(backend);
  window.addEventListener('hashchange', render);
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
