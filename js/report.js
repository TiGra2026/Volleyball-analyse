import { POINT_TYPES, ERROR_TYPES } from './constants.js';
import { playerLine, playerTrend } from './stats.js';
import { stackedBars, lineChart, COLORS } from './charts.js';
import { downloadOrShare, playerCsv } from './exportImport.js';
import { fmtDate } from './dom.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const F = 'font-family="system-ui, sans-serif"';

function embed(svg, x, y, w) {
  const [, vw, vh] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  const h = (w * vh) / vw;
  return { svg: svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `), h };
}

const kpi = (x, y, label, value, color) =>
  `<rect x="${x}" y="${y}" width="300" height="130" rx="18" fill="#f1f5f9"/>`
  + `<text x="${x + 150}" y="${y + 78}" text-anchor="middle" font-size="64" font-weight="800" fill="${color}" ${F}>${value}</text>`
  + `<text x="${x + 150}" y="${y + 112}" text-anchor="middle" font-size="22" fill="#334155" ${F}>${label}</text>`;

/** Reiner SVG-String (1080×1350) für den Spieler-Bericht. */
export function reportSvg(player, matches, scope, subtitle) {
  const l = playerLine(matches, player);
  const trend = playerTrend(matches, player.id);
  const typed = (obj, table, colors) => Object.entries(table).map(([k, label]) => ({ value: obj[k], color: colors[k], label }))
    .concat([{ value: obj.none, color: colors.none, label: 'ohne Angabe' }]);
  let y = 0;
  let body = `<rect width="1080" height="1350" fill="#fff"/><rect width="1080" height="210" fill="#0f172a"/>`
    + `<text x="40" y="70" font-size="28" fill="#cbd5e1" ${F}>Volleyball-Analyse</text>`
    + `<text x="40" y="140" font-size="64" font-weight="800" fill="#fff" ${F}>#${esc(player.number)} ${esc(player.name)}</text>`
    + `<text x="40" y="188" font-size="26" fill="#e2e8f0" ${F}>${esc(subtitle)}</text>`;
  y = 250;
  const bal = l.balance;
  body += kpi(40, y, 'Punkte', l.points, '#15803d') + kpi(390, y, 'Fehler', l.errors, '#b91c1c')
    + kpi(740, y, 'Bilanz', (bal > 0 ? '+' : '') + bal, bal >= 0 ? '#15803d' : '#b91c1c');
  y += 170;
  if (scope === 'season') {
    body += `<text x="40" y="${y + 26}" font-size="24" fill="#334155" ${F}>${l.matches} Spiele · Ø ${l.avgPoints.toFixed(1)} Punkte · Ø ${l.avgErrors.toFixed(1)} Fehler pro Spiel</text>`;
    y += 50;
  }
  const section = (title, svg) => {
    body += `<text x="40" y="${y + 28}" font-size="30" font-weight="700" fill="#0f172a" ${F}>${title}</text>`;
    const e = embed(svg, 20, y + 40, 1040);
    body += e.svg;
    y += 40 + e.h + 20;
  };
  section('Punkte nach Art', stackedBars([{ label: 'Punkte', segments: typed(l.pointsByType, POINT_TYPES, COLORS.points) }]));
  section('Fehler nach Art', stackedBars([{ label: 'Fehler', segments: typed(l.errorsByType, ERROR_TYPES, COLORS.errors) }]));
  if (scope === 'season' && trend.length) {
    section('Verlauf pro Spiel', lineChart([
      { label: 'Punkte', color: '#15803d', values: trend.map((t) => t.points) },
      { label: 'Fehler', color: '#b91c1c', values: trend.map((t) => t.errors) },
      { label: 'Bilanz', color: '#1d4ed8', values: trend.map((t) => t.balance) },
    ], trend.map((t) => fmtDate(t.date).slice(0, 5))));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">${body}</svg>`;
}

export async function renderPlayerReport(player, matches, scope, subtitle) {
  const svg = reportSvg(player, matches, scope, subtitle);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Bild konnte nicht erzeugt werden')); img.src = url; });
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    c.getContext('2d').drawImage(img, 0, 0, 1080, 1350);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG fehlgeschlagen'))), 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}

const safe = (s) => String(s).replace(/[^\p{L}\p{N}_-]+/gu, '_');

export async function sharePlayerReport(player, matches, scope, subtitle) {
  const blob = await renderPlayerReport(player, matches, scope, subtitle);
  await downloadOrShare(`Bericht_${safe(player.name)}_${safe(subtitle)}.png`, 'image/png', blob);
}

export async function sharePlayerCsv(player, matches, label) {
  await downloadOrShare(`Daten_${safe(player.name)}_${safe(label)}.csv`, 'text/csv', playerCsv(matches, player));
}
