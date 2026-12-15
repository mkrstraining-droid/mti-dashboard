// Small dependency-free SVG charts with hover tooltips.
const NS = 'http://www.w3.org/2000/svg';
const tip = () => document.getElementById('tooltip');

export function showTip(e, html) {
  const t = tip(); t.innerHTML = html; t.classList.remove('hidden');
  const r = t.getBoundingClientRect();
  let x = e.clientX + 14, y = e.clientY + 14;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
export function hideTip() { tip().classList.add('hidden'); }

function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function legendHTML(series) {
  if (series.length < 2) return '';
  return '<div class="legend">' + series.map(s =>
    `<span><i class="${s.type === 'line' ? (s.dash ? 'dash' : 'line') : ''}" style="${s.dash ? '' : 'background:' + s.color}"></i>${s.name}</span>`).join('') + '</div>';
}
function rowHTML(s, v, fmt) {
  return `<div class="row"><span><i style="background:${s.dash ? 'var(--text-secondary)' : s.color}"></i>${s.name}</span><b>${v == null ? '–' : fmt(v)}</b></div>`;
}

/**
 * Grouped bar chart, optionally with line series (e.g. target) sharing the same axis.
 * series: [{ name, values[], color, type: 'bar'|'line', dash }]
 */
export function barChart(container, { labels, series, fmt = (v) => v.toLocaleString(), height = 260, axisFmt }) {
  axisFmt ||= fmt;
  container.innerHTML = legendHTML(series) + '<div class="chart"></div>';
  const host = container.querySelector('.chart');
  const W = Math.max(host.clientWidth || 600, 320), H = height;
  const m = { l: 56, r: 10, t: 10, b: 28 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const max = niceMax(Math.max(...series.flatMap(s => s.values.filter(v => v != null))));
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' }, host);
  const y = (v) => m.t + ih - (v / max) * ih;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: i ? 'grid-line' : 'axis-line' }, svg);
    el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, svg).textContent = axisFmt(v);
  }
  const band = iw / labels.length;
  const bars = series.filter(s => s.type !== 'line');
  const gap = 2, bw = Math.min(28, (band * 0.72 - gap * (bars.length - 1)) / Math.max(bars.length, 1));
  const groupW = bw * bars.length + gap * (bars.length - 1);
  const every = Math.ceil(labels.length / Math.floor(iw / 44));
  labels.forEach((lab, i) => {
    const cx = m.l + band * i + band / 2;
    if (i % every === 0) el('text', { x: cx, y: H - 8, 'text-anchor': 'middle' }, svg).textContent = lab;
    bars.forEach((s, j) => {
      const v = s.values[i]; if (v == null || v <= 0) return;
      const x = cx - groupW / 2 + j * (bw + gap), h = Math.max(1, (v / max) * ih), r = Math.min(4, bw / 2, h);
      const top = y(v);
      el('path', { d: `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${y(0)} Z`, fill: s.color }, svg);
    });
  });
  series.filter(s => s.type === 'line').forEach(s => {
    const pts = s.values.map((v, i) => v == null ? null : [m.l + band * i + band / 2, y(v)]);
    const d = pts.reduce((acc, p, i) => p ? acc + (acc && pts[i - 1] ? 'L' : 'M') + p[0] + ',' + p[1] : acc, '');
    el('path', { d, fill: 'none', stroke: s.dash ? 'var(--text-secondary)' : s.color, 'stroke-width': 2, 'stroke-dasharray': s.dash ? '5 4' : '' }, svg);
  });
  // Hover targets: one per category, full height
  labels.forEach((lab, i) => {
    const hl = el('rect', { x: m.l + band * i, y: m.t, width: band, height: ih, fill: 'var(--text-primary)', opacity: 0 }, svg);
    hl.addEventListener('mousemove', (e) => { hl.setAttribute('opacity', 0.04); showTip(e, `<b>${lab}</b>` + series.map(s => rowHTML(s, s.values[i], fmt)).join('')); });
    hl.addEventListener('mouseleave', () => { hl.setAttribute('opacity', 0); hideTip(); });
  });
}

/** Multi-line chart with crosshair tooltip. series: [{ name, values[], color, dash }] */
export function lineChart(container, { labels, series, fmt = (v) => v.toLocaleString(), height = 260, axisFmt }) {
  axisFmt ||= fmt;
  container.innerHTML = legendHTML(series.map(s => ({ ...s, type: 'line' }))) + '<div class="chart"></div>';
  const host = container.querySelector('.chart');
  const W = Math.max(host.clientWidth || 600, 320), H = height;
  const m = { l: 56, r: 64, t: 10, b: 28 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const max = niceMax(Math.max(...series.flatMap(s => s.values.filter(v => v != null))));
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' }, host);
  const x = (i) => m.l + (labels.length === 1 ? iw / 2 : (iw * i) / (labels.length - 1));
  const y = (v) => m.t + ih - (v / max) * ih;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: i ? 'grid-line' : 'axis-line' }, svg);
    el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, svg).textContent = axisFmt(v);
  }
  labels.forEach((lab, i) => el('text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, svg).textContent = lab);
  const ends = [];
  series.forEach(s => {
    const pts = s.values.map((v, i) => v == null ? null : [x(i), y(v)]);
    const d = pts.reduce((acc, p, i) => p ? acc + (pts[i - 1] ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1) : acc, '');
    el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-dasharray': s.dash ? '5 4' : '' }, svg);
    const lastI = s.values.map((v, i) => v == null ? -1 : i).filter(i => i >= 0).pop();
    if (lastI != null && series.length <= 4) {
      el('circle', { cx: x(lastI), cy: y(s.values[lastI]), r: 4, fill: s.color, stroke: 'var(--surface-1)', 'stroke-width': 2 }, svg);
      ends.push({ name: s.name, x: x(lastI) + 8, y: y(s.values[lastI]) + 4 });
    }
  });
  // direct end labels, nudged apart so they never overlap
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
  ends.forEach(e => { el('text', { x: e.x, y: e.y, style: 'fill:var(--text-primary);font-weight:600' }, svg).textContent = e.name; });
  const cross = el('line', { y1: m.t, y2: m.t + ih, stroke: 'var(--text-secondary)', 'stroke-width': 1, opacity: 0 }, svg);
  const dots = series.map(s => el('circle', { r: 4, fill: s.color, stroke: 'var(--surface-1)', 'stroke-width': 2, opacity: 0 }, svg));
  const hit = el('rect', { x: m.l, y: m.t, width: iw, height: ih, class: 'hit' }, svg);
  hit.addEventListener('mousemove', (e) => {
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(labels.length - 1, Math.round(((px - m.l) / iw) * (labels.length - 1))));
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('opacity', .5);
    series.forEach((s, j) => { const v = s.values[i]; dots[j].setAttribute('opacity', v == null ? 0 : 1); if (v != null) { dots[j].setAttribute('cx', x(i)); dots[j].setAttribute('cy', y(v)); } });
    showTip(e, `<b>${labels[i]}</b>` + series.map(s => rowHTML(s, s.values[i], fmt)).join(''));
  });
  hit.addEventListener('mouseleave', () => { cross.setAttribute('opacity', 0); dots.forEach(d => d.setAttribute('opacity', 0)); hideTip(); });
}
