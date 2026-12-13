export const COLORS = {
  points: { attack: '#1d4ed8', block: '#0f766e', ace: '#7e22ce', none: '#6b7280' },
  errors: { attack: '#b91c1c', serve: '#c2410c', reception: '#a16207', other: '#1f2937', none: '#6b7280' },
  us: '#1d4ed8', them: '#b91c1c', gift: '#0f766e',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const trunc = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
const FONT = 'font-family="system-ui, sans-serif"';

const open = (w, h, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="${esc(title || 'Grafik')}">`;

function noData(title) {
  return `${open(640, 80, title)}<text x="320" y="46" text-anchor="middle" font-size="18" fill="#475569" ${FONT}>Noch keine Daten</text></svg>`;
}

function legend(items, y, W = 640) {
  let x = 10;
  let row = 0;
  let out = '';
  for (const it of items) {
    const w = 28 + it.label.length * 8.5;
    if (x + w > W - 10 && x > 10) { x = 10; row += 1; }
    out += `<rect x="${x}" y="${y + row * 24}" width="14" height="14" rx="3" fill="${it.color}"/>`
      + `<text x="${x + 20}" y="${y + row * 24 + 12}" font-size="14" fill="#0f172a" ${FONT}>${esc(it.label)}</text>`;
    x += w;
  }
  return { svg: out, height: (row + 1) * 24 };
}

const uniqueLegend = (rows) => {
  const seen = new Map();
  for (const r of rows) for (const s of r.segments) if (!seen.has(s.label)) seen.set(s.label, s.color);
  return [...seen].map(([label, color]) => ({ label, color }));
};

/** Horizontale gestapelte Balken. rows: [{label, segments:[{value,color,label}]}] */
export function stackedBars(rows, opts = {}) {
  const totals = rows.map((r) => r.segments.reduce((s, x) => s + x.value, 0));
  if (!rows.length || Math.max(0, ...totals) === 0) return noData(opts.title);
  const W = 640, left = 150, right = 50, rowH = 34;
  const barW = W - left - right;
  const max = Math.max(...totals);
  const lg = legend(uniqueLegend(rows), 12 + rows.length * rowH + 10, W);
  const H = 12 + rows.length * rowH + 10 + lg.height + 10;
  let out = open(W, H, opts.title);
  rows.forEach((r, i) => {
    const y = 12 + i * rowH;
    out += `<text x="${left - 8}" y="${y + 19}" text-anchor="end" font-size="15" fill="#0f172a" ${FONT}>${esc(trunc(r.label, 18))}</text>`;
    let x = left;
    for (const s of r.segments) {
      if (s.value <= 0) continue;
      const w = (s.value / max) * barW;
      out += `<rect x="${x.toFixed(1)}" y="${y + 3}" width="${w.toFixed(1)}" height="${rowH - 10}" fill="${s.color}"><title>${esc(s.label)}: ${s.value}</title></rect>`;
      if (w >= 20) out += `<text x="${(x + w / 2).toFixed(1)}" y="${y + 20}" text-anchor="middle" font-size="13" fill="#fff" ${FONT}>${s.value}</text>`;
      x += w;
    }
    out += `<text x="${(x + 6).toFixed(1)}" y="${y + 20}" font-size="14" font-weight="700" fill="#0f172a" ${FONT}>${totals[i]}</text>`;
  });
  return out + lg.svg + '</svg>';
}

/** Liniendiagramm. series: [{label,color,values}] */
export function lineChart(series, xLabels, opts = {}) {
  const n = xLabels.length;
  if (!series.length || n === 0 || series.every((s) => s.values.length === 0)) return noData(opts.title);
  const W = 640, H0 = 260, L = 44, R = 16, T = 14, B = 34;
  const all = series.flatMap((s) => s.values);
  let lo = Math.min(0, ...all);
  let hi = Math.max(1, ...all);
  const step = Math.max(1, Math.ceil((hi - lo) / 5));
  hi = lo + Math.ceil((hi - lo) / step) * step;
  const X = (i) => (n === 1 ? (L + W - R) / 2 : L + (i / (n - 1)) * (W - L - R));
  const Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H0 - T - B);
  const lg = legend(series.map((s) => ({ label: s.label, color: s.color })), H0 + 6, W);
  let out = open(W, H0 + 6 + lg.height + 6, opts.title);
  for (let v = lo; v <= hi; v += step) {
    out += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#cbd5e1" stroke-width="1"/>`
      + `<text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="#334155" ${FONT}>${v}</text>`;
  }
  const every = Math.ceil(n / 10);
  xLabels.forEach((lab, i) => {
    if (i % every === 0) out += `<text x="${X(i)}" y="${H0 - 12}" text-anchor="middle" font-size="12" fill="#334155" ${FONT}>${esc(trunc(lab, 8))}</text>`;
  });
  const dashes = ['', '8 4', '2 4'];
  series.forEach((s, k) => {
    const pts = s.values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    out += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="3" stroke-dasharray="${dashes[k % 3]}"/>`;
    if (s.values.length <= 40) s.values.forEach((v, i) => {
      out += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4" fill="${s.color}"><title>${esc(s.label)}: ${v}</title></circle>`;
    });
  });
  return out + lg.svg + '</svg>';
}

/** Ringdiagramm. parts: [{label,value,color}] */
export function donut(parts, opts = {}) {
  const ps = parts.filter((p) => p.value > 0);
  const total = ps.reduce((s, p) => s + p.value, 0);
  if (!total) return noData(opts.title);
  const W = 640, H = 220, cx = 110, cy = 110, r = 72, sw = 34;
  const C = 2 * Math.PI * r;
  let out = open(W, H, opts.title);
  let off = 0;
  for (const p of ps) {
    const len = (p.value / total) * C;
    out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${sw}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${esc(p.label)}: ${p.value}</title></circle>`;
    off += len;
  }
  out += `<text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="26" font-weight="700" fill="#0f172a" ${FONT}>${total}</text>`;
  ps.forEach((p, i) => {
    const y = 50 + i * 30;
    out += `<rect x="240" y="${y}" width="16" height="16" rx="3" fill="${p.color}"/>`
      + `<text x="266" y="${y + 13}" font-size="16" fill="#0f172a" ${FONT}>${esc(p.label)}: ${p.value} (${Math.round((p.value / total) * 100)}%)</text>`;
  });
  return out + '</svg>';
}
