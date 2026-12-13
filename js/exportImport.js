import { POINT_TYPES, ERROR_TYPES } from './constants.js';
import { playerTrend, playerLine } from './stats.js';

export function exportAll(state) {
  return JSON.stringify({ app: 'volleyball-analyse', version: 1, exportedAt: Date.now(), data: state }, null, 1);
}

export function importAll(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { return { ok: false, error: 'Die Datei ist kein gültiges JSON.' }; }
  if (!obj || obj.app !== 'volleyball-analyse') return { ok: false, error: 'Das ist keine Sicherung dieser App.' };
  if (obj.version !== 1) return { ok: false, error: `Nicht unterstützte Version (${obj.version}).` };
  const d = obj.data;
  const ok = d && Array.isArray(d.players) && Array.isArray(d.matches) && Array.isArray(d.seasons)
    && d.matches.every((m) => Array.isArray(m.actions) && Array.isArray(m.playerIds));
  if (!ok) return { ok: false, error: 'Die Sicherung ist unvollständig oder beschädigt.' };
  return { ok: true, state: d };
}

const esc = (v) => {
  const s = String(v ?? '');
  return /[;",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function playerCsv(matches, player) {
  const pKeys = Object.keys(POINT_TYPES);
  const eKeys = Object.keys(ERROR_TYPES);
  const head = ['Datum', 'Gegner', 'Punkte', 'Fehler', 'Bilanz',
    ...pKeys.map((k) => `Punkte ${POINT_TYPES[k]}`), 'Punkte ohne Angabe',
    ...eKeys.map((k) => `Fehler ${ERROR_TYPES[k]}`), 'Fehler ohne Angabe'];
  const rows = [head];
  for (const t of playerTrend(matches, player.id)) {
    const m = matches.find((x) => x.id === t.matchId);
    const l = playerLine([m], player);
    rows.push([t.date, t.opponent, t.points, t.errors, t.balance,
      ...pKeys.map((k) => l.pointsByType[k]), l.pointsByType.none,
      ...eKeys.map((k) => l.errorsByType[k]), l.errorsByType.none]);
  }
  return '﻿' + rows.map((r) => r.map(esc).join(';')).join('\n') + '\n';
}

/** Teilen-Menü des Geräts, sonst Download. */
export async function downloadOrShare(filename, mime, content) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const file = new File([blob], filename, { type: mime });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
