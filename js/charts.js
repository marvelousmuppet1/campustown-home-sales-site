// Small SVG chart library for the site. Colors come from CSS classes, so charts follow the theme.
// Chart types: horizontal bar (with negatives), dumbbell, slope, column, histogram.

const SVGNS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// ---------- text measuring ----------
const measureCanvas = document.createElement('canvas').getContext('2d');
function textWidth(str, size = 12, weight = 400) {
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  measureCanvas.font = `${weight} ${size}px ${family}`;
  return measureCanvas.measureText(String(str)).width;
}

// ---------- scales and ticks ----------
function niceTicks(lo, hi, count = 5) {
  if (lo === hi) { hi = lo + 1; }
  const span = hi - lo;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(+v.toFixed(10));
  return ticks;
}
// Keep every k-th tick so tick labels never overlap.
function fitTicks(ticks, toX, label, fs = 11) {
  const w = Math.max(...ticks.map(t => textWidth(label(t), fs))) + 12;
  for (let k = 1; k <= ticks.length; k++) {
    const kept = ticks.filter((_, i) => i % k === 0);
    if (kept.length < 2 || Math.abs(toX(kept[1]) - toX(kept[0])) >= w) return kept;
  }
  return [ticks[0]];
}
const linear = (d0, d1, r0, r1) => v => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

// ---------- tooltip ----------
const tooltip = document.createElement('div');
tooltip.className = 'tooltip';
tooltip.setAttribute('role', 'tooltip');
document.addEventListener('DOMContentLoaded', () => document.body.appendChild(tooltip));
function placeTooltip(x, y) {
  // Keep the tooltip fully inside the visible page (the scrollbar is not counted).
  const pad = 14, edge = 8;
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  tooltip.style.maxWidth = Math.min(260, vw - edge * 2) + 'px';
  const w = tooltip.offsetWidth, h = tooltip.offsetHeight;
  let left = x + pad, top = y + pad;
  if (left + w > vw - edge) left = x - w - pad;
  if (top + h > vh - edge) top = y - h - pad;
  left = Math.max(edge, Math.min(left, vw - w - edge));
  top = Math.max(edge, Math.min(top, vh - h - edge));
  tooltip.style.left = left + 'px';
  tooltip.style.top = top + 'px';
}
document.addEventListener('pointerover', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) return;
  tooltip.innerHTML = t.getAttribute('data-tip');
  tooltip.classList.add('show');
  placeTooltip(e.clientX, e.clientY);
});
document.addEventListener('pointermove', e => {
  if (tooltip.classList.contains('show')) placeTooltip(e.clientX, e.clientY);
});
document.addEventListener('pointerout', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (t && !t.contains(e.relatedTarget)) tooltip.classList.remove('show');
});
window.addEventListener('scroll', () => tooltip.classList.remove('show'), { passive: true });

// ---------- mounting (re-render when the container width changes) ----------
const resizeObserver = new ResizeObserver(entries => {
  for (const e of entries) {
    const el = e.target;
    const w = Math.round(e.contentRect.width);
    if (el._chart && w && w !== el._chartWidth) { el._chartWidth = w; el._chart(); }
  }
});
function mount(el, opts, draw) {
  el._chart = () => {
    const width = el.clientWidth || 640;
    const head = `<div class="chart-head"><h3 class="chart-title">${esc(opts.title)}</h3>${opts.legend ? `<div class="legend">${opts.legend}</div>` : ''}</div>`;
    if (opts.empty) {
      el.innerHTML = head + `<p class="chart-empty">${opts.empty}</p>`;
      return;
    }
    el.innerHTML = head + draw(width);
  };
  el._chartWidth = el.clientWidth;
  el._chart();
  resizeObserver.observe(el);
}

function svgOpen(w, h, label) {
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">`;
}
function axisTitles(w, h, plot, xLabel, yLabel) {
  let s = '';
  if (xLabel) s += `<text class="axis-title" x="${(plot.x0 + plot.x1) / 2}" y="${h - 4}" text-anchor="middle">${esc(xLabel)}</text>`;
  if (yLabel) s += `<text class="axis-title" transform="translate(12 ${(plot.y0 + plot.y1) / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>`;
  return s;
}
const hlClass = h => (h === true ? ' hl' : h ? ' ' + h : '');

// ---------- horizontal bar chart (supports negative values) ----------
// data: [{label, value, valueLabel, highlight, tip}]
function barChart(el, o) {
  if (!o.data.length) return mount(el, { ...o, empty: o.emptyText || 'No sales match these settings.' });
  mount(el, o, W => {
    const fs = W < 480 ? 11 : 12;
    const rowH = o.rowHeight || (W < 480 ? 24 : 26);
    const barH = Math.round(rowH * 0.62);
    const yTitleW = o.yLabel ? 28 : 0;
    const labelW = Math.min(Math.max(...o.data.map(d => textWidth(d.label, fs))) + 10, W * (W < 480 ? 0.36 : 0.3));
    const vlabels = o.data.map(d => d.valueLabel ?? o.fmt(d.value));
    const vw = Math.max(...vlabels.map(t => textWidth(t, fs, 600))) + 10;
    const vals = o.data.map(d => d.value);
    const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    const ticks = niceTicks(lo, hi, W < 480 ? 3 : 5).filter(t => t >= lo - 1e-9 && t <= hi + (hi - lo) * 0.25);
    const d0 = Math.min(lo, ticks[0]), d1 = Math.max(hi, ticks[ticks.length - 1]);
    const plot = { x0: yTitleW + labelW + (lo < 0 ? vw : 0), x1: W - vw, y0: 6, y1: 6 + o.data.length * rowH };
    const H = plot.y1 + 46;
    const x = linear(d0, d1, plot.x0, plot.x1);
    let s = svgOpen(W, H, o.title);
    const tl = t => (o.tickFmt ? o.tickFmt(t) : o.fmt(t));
    const shown = fitTicks(ticks, x, tl);
    if (lo < 0 && !shown.includes(0)) shown.push(0);
    for (const t of shown) {
      const tx = x(t);
      s += `<line class="grid${t === 0 ? ' zero' : ''}" x1="${tx}" x2="${tx}" y1="${plot.y0}" y2="${plot.y1}"/>`;
      s += `<text class="tick" x="${tx}" y="${plot.y1 + 16}" text-anchor="middle">${esc(tl(t))}</text>`;
    }
    o.data.forEach((d, i) => {
      const cy = plot.y0 + i * rowH + rowH / 2;
      const xa = x(0), xb = x(d.value);
      const bx = Math.min(xa, xb), bw = Math.max(Math.abs(xb - xa), 1.5);
      const tip = d.tip ? ` data-tip="${esc(d.tip)}"` : '';
      s += `<g class="row${hlClass(d.highlight)}"${tip}>`;
      s += `<rect class="hit" x="0" y="${cy - rowH / 2}" width="${W}" height="${rowH}"/>`;
      s += `<text class="cat" x="${yTitleW + labelW - 8}" y="${cy}" dy="0.35em" text-anchor="end" font-size="${fs}">${esc(d.label)}</text>`;
      s += `<rect class="bar" x="${bx}" y="${cy - barH / 2}" width="${bw}" height="${barH}" rx="3"/>`;
      const neg = d.value < 0;
      s += `<text class="val" x="${neg ? bx - 6 : bx + bw + 6}" y="${cy}" dy="0.35em" text-anchor="${neg ? 'end' : 'start'}" font-size="${fs}">${esc(vlabels[i])}</text>`;
      s += `</g>`;
    });
    s += axisTitles(W, H, plot, o.xLabel, o.yLabel) + '</svg>';
    return s;
  });
}

// ---------- dumbbell chart: two values per row (e.g. median and mean) ----------
// data: [{label, a, b, valueLabel, highlight, tip}]; a = first marker, b = second marker
function dumbbellChart(el, o) {
  if (!o.data.length) return mount(el, { ...o, empty: 'No data.' });
  mount(el, o, W => {
    const fs = W < 480 ? 11 : 12;
    const rowH = W < 480 ? 24 : 26;
    const yTitleW = o.yLabel ? 28 : 0;
    const labelW = Math.min(Math.max(...o.data.map(d => textWidth(d.label, fs))) + 10, W * (W < 480 ? 0.36 : 0.3));
    const vw = Math.max(...o.data.map(d => textWidth(d.valueLabel, fs, 600))) + 12;
    const all = o.data.flatMap(d => [d.a, d.b]);
    const ticks = niceTicks(0, Math.max(...all), W < 480 ? 3 : 5);
    const plot = { x0: yTitleW + labelW, x1: W - vw, y0: 6, y1: 6 + o.data.length * rowH };
    const H = plot.y1 + 46;
    const x = linear(0, ticks[ticks.length - 1], plot.x0, plot.x1);
    let s = svgOpen(W, H, o.title);
    for (const t of fitTicks(ticks, x, o.tickFmt)) {
      s += `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${plot.y0}" y2="${plot.y1}"/>`;
      s += `<text class="tick" x="${x(t)}" y="${plot.y1 + 16}" text-anchor="middle">${esc(o.tickFmt(t))}</text>`;
    }
    o.data.forEach((d, i) => {
      const cy = plot.y0 + i * rowH + rowH / 2;
      const xa = x(d.a), xb = x(d.b);
      s += `<g class="row${hlClass(d.highlight)}" data-tip="${esc(d.tip)}">`;
      s += `<rect class="hit" x="0" y="${cy - rowH / 2}" width="${W}" height="${rowH}"/>`;
      s += `<text class="cat" x="${yTitleW + labelW - 8}" y="${cy}" dy="0.35em" text-anchor="end" font-size="${fs}">${esc(d.label)}</text>`;
      s += `<line class="link" x1="${xa}" x2="${xb}" y1="${cy}" y2="${cy}"/>`;
      s += `<circle class="dot-a" cx="${xa}" cy="${cy}" r="5"/><circle class="dot-b" cx="${xb}" cy="${cy}" r="5"/>`;
      s += `<text class="val" x="${Math.max(xa, xb) + 10}" y="${cy}" dy="0.35em" font-size="${fs}">${esc(d.valueLabel)}</text>`;
      s += `</g>`;
    });
    s += axisTitles(W, H, plot, o.xLabel, o.yLabel) + '</svg>';
    return s;
  });
}

// ---------- slope chart: rank in two scenarios ----------
// data: [{label, left, right, highlight, tip}] (ranks, 1 = top)
function slopeChart(el, o) {
  mount(el, o, fullW => {
    const W = Math.min(fullW, 760);
    const fs = W < 480 ? 10.5 : 12;
    const n = Math.max(...o.data.flatMap(d => [d.left, d.right]));
    const rowH = W < 480 ? 21 : 24;
    const labelW = Math.max(...o.data.map(d => textWidth(`${d.left}. ${d.label}`, fs, 600))) + 14;
    const yTitleW = 28;
    const plot = { x0: yTitleW + labelW, x1: W - labelW, y0: 34, y1: 34 + (n - 1) * rowH };
    const H = plot.y1 + 44;
    const y = r => plot.y0 + (r - 1) * rowH;
    let s = svgOpen(W, H, o.title).replace('class="chart-svg"', 'class="chart-svg centered"');
    s += `<text class="col-head" x="${plot.x0 + 4}" y="14" text-anchor="end">${esc(o.leftHead)}</text>`;
    s += `<text class="col-head" x="${plot.x1 - 4}" y="14" text-anchor="start">${esc(o.rightHead)}</text>`;
    s += `<line class="grid" x1="${plot.x0}" x2="${plot.x0}" y1="${plot.y0 - 10}" y2="${plot.y1 + 10}"/>`;
    s += `<line class="grid" x1="${plot.x1}" x2="${plot.x1}" y1="${plot.y0 - 10}" y2="${plot.y1 + 10}"/>`;
    // draw unchanged lines first so highlighted ones sit on top
    const ordered = [...o.data].sort((a, b) => (a.highlight ? 1 : 0) - (b.highlight ? 1 : 0));
    for (const d of ordered) {
      const y0 = y(d.left), y1 = y(d.right);
      s += `<g class="row slope${hlClass(d.highlight)}" data-tip="${esc(d.tip)}">`;
      s += `<line class="hitline" x1="${plot.x0}" x2="${plot.x1}" y1="${y0}" y2="${y1}"/>`;
      s += `<line class="link" x1="${plot.x0}" x2="${plot.x1}" y1="${y0}" y2="${y1}"/>`;
      s += `<circle class="dot-a" cx="${plot.x0}" cy="${y0}" r="4"/><circle class="dot-a" cx="${plot.x1}" cy="${y1}" r="4"/>`;
      s += `<text class="cat" x="${plot.x0 - 9}" y="${y0}" dy="0.35em" text-anchor="end" font-size="${fs}">${d.left}. ${esc(d.label)}</text>`;
      s += `<text class="cat" x="${plot.x1 + 9}" y="${y1}" dy="0.35em" font-size="${fs}">${d.right}. ${esc(d.label)}</text>`;
      s += `</g>`;
    }
    s += `<text class="axis-title" transform="translate(12 ${(plot.y0 + plot.y1) / 2}) rotate(-90)" text-anchor="middle">${esc(o.yLabel)}</text>`;
    s += `<text class="axis-title" x="${W / 2}" y="${H - 4}" text-anchor="middle">${esc(o.xLabel)}</text>`;
    return s + '</svg>';
  });
}

// ---------- vertical column chart ----------
// data: [{label, value, valueLabel, highlight, tip}]
function columnChart(el, o) {
  if (!o.data.length) return mount(el, { ...o, empty: o.emptyText || 'No sales match these settings.' });
  mount(el, o, W => {
    const fs = W < 480 ? 10 : 12;
    const yTitleW = 28;
    const maxV = Math.max(...o.data.map(d => d.value), 1);
    const ticks = niceTicks(0, maxV, 4);
    const tickW = Math.max(...ticks.map(t => textWidth(o.fmt(t), fs))) + 8;
    const plot = { x0: yTitleW + tickW, x1: W - 6, y0: 22, y1: 250 };
    const H = plot.y1 + 48;
    const y = linear(0, ticks[ticks.length - 1], plot.y1, plot.y0);
    const band = (plot.x1 - plot.x0) / o.data.length;
    const bw = Math.max(band * 0.68, 2);
    let s = svgOpen(W, H, o.title);
    for (const t of ticks) {
      s += `<line class="grid${t === 0 ? ' zero' : ''}" x1="${plot.x0}" x2="${plot.x1}" y1="${y(t)}" y2="${y(t)}"/>`;
      s += `<text class="tick" x="${plot.x0 - 6}" y="${y(t)}" dy="0.35em" text-anchor="end">${esc(o.fmt(t))}</text>`;
    }
    o.data.forEach((d, i) => {
      const cx = plot.x0 + band * i + band / 2;
      const top = y(d.value);
      s += `<g class="row${hlClass(d.highlight)}" data-tip="${esc(d.tip)}">`;
      s += `<rect class="hit" x="${cx - band / 2}" y="${plot.y0}" width="${band}" height="${plot.y1 - plot.y0}"/>`;
      s += `<rect class="bar" x="${cx - bw / 2}" y="${top}" width="${bw}" height="${Math.max(plot.y1 - top, 0)}" rx="2"/>`;
      if (o.showValues !== false) s += `<text class="val" x="${cx}" y="${top - 5}" text-anchor="middle" font-size="${fs}">${esc(d.valueLabel ?? o.fmt(d.value))}</text>`;
      s += `<text class="tick" x="${cx}" y="${plot.y1 + 16}" text-anchor="middle" font-size="${fs}">${esc(W < 480 && d.shortLabel ? d.shortLabel : d.label)}</text>`;
      s += `</g>`;
    });
    s += axisTitles(W, H, plot, o.xLabel, o.yLabel) + '</svg>';
    return s;
  });
}

// ---------- line chart ----------
// points: [{label, value, tip}] in order; labels are shown sparsely on the x axis
function lineChart(el, o) {
  if (!o.points.length) return mount(el, { ...o, empty: o.emptyText || 'No sales match these filters.' });
  mount(el, o, W => {
    const fs = W < 480 ? 10.5 : 12;
    const yTitleW = 28;
    const vals = o.points.map(p => p.value);
    const yt = niceTicks(Math.min(...vals) * 0.9, Math.max(...vals) * 1.05, 4);
    const tickW = Math.max(...yt.map(t => textWidth(o.tickFmt(t), fs))) + 8;
    const lastLabel = o.fmt(vals[vals.length - 1]);
    const plot = { x0: yTitleW + tickW, x1: W - 12, y0: 26, y1: 230 };
    const H = plot.y1 + 48;
    const n = o.points.length;
    const x = i => n === 1 ? (plot.x0 + plot.x1) / 2 : plot.x0 + (i / (n - 1)) * (plot.x1 - plot.x0);
    const y = linear(yt[0], yt[yt.length - 1], plot.y1, plot.y0);
    let s = svgOpen(W, H, o.title);
    for (const t of yt) {
      s += `<line class="grid" x1="${plot.x0}" x2="${plot.x1}" y1="${y(t)}" y2="${y(t)}"/>`;
      s += `<text class="tick" x="${plot.x0 - 6}" y="${y(t)}" dy="0.35em" text-anchor="end">${esc(o.tickFmt(t))}</text>`;
    }
    const every = Math.ceil(n / Math.max(2, Math.floor((plot.x1 - plot.x0) / 64)));
    o.points.forEach((p, i) => {
      if (i % every === 0 || i === n - 1) s += `<text class="tick" x="${x(i)}" y="${plot.y1 + 16}" text-anchor="middle">${esc(p.label)}</text>`;
    });
    s += `<path class="line" d="${o.points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('')}"/>`;
    o.points.forEach((p, i) => {
      s += `<g class="row hl" data-tip="${esc(p.tip)}"><rect class="hit" x="${x(i) - 14}" y="${plot.y0}" width="28" height="${plot.y1 - plot.y0}"/><circle class="pt" cx="${x(i)}" cy="${y(p.value)}" r="3.5"/></g>`;
    });
    s += `<text class="val halo" x="${x(n - 1)}" y="${y(vals[n - 1]) - 12}" text-anchor="end" font-size="${fs}">${esc(lastLabel)}</text>`;
    s += axisTitles(W, H, plot, o.xLabel, o.yLabel) + '</svg>';
    return s;
  });
}

// ---------- histogram with a marker line ----------
// bins: [{x0, x1, count}], marker: {value, label}
function histogram(el, o) {
  if (!o.bins.length) return mount(el, { ...o, empty: o.emptyText || 'No sales match these settings.' });
  mount(el, o, W => {
    const fs = W < 480 ? 10.5 : 12;
    const yTitleW = 28;
    const maxC = Math.max(...o.bins.map(b => b.count), 1);
    const yt = niceTicks(0, maxC, 4);
    const tickW = Math.max(...yt.map(t => textWidth(fmt.int(t), fs))) + 8;
    const plot = { x0: yTitleW + tickW, x1: W - 10, y0: 26, y1: 240 };
    const H = plot.y1 + 48;
    const xMin = o.bins[0].x0, xMax = o.bins[o.bins.length - 1].x1;
    const x = linear(xMin, xMax, plot.x0, plot.x1);
    const y = linear(0, yt[yt.length - 1], plot.y1, plot.y0);
    let s = svgOpen(W, H, o.title);
    for (const t of yt) {
      s += `<line class="grid${t === 0 ? ' zero' : ''}" x1="${plot.x0}" x2="${plot.x1}" y1="${y(t)}" y2="${y(t)}"/>`;
      s += `<text class="tick" x="${plot.x0 - 6}" y="${y(t)}" dy="0.35em" text-anchor="end">${fmt.int(t)}</text>`;
    }
    const xt = fitTicks(niceTicks(xMin, xMax, W < 480 ? 4 : 8).filter(t => t >= xMin && t <= xMax), x, o.xFmt);
    for (const t of xt) s += `<text class="tick" x="${x(t)}" y="${plot.y1 + 16}" text-anchor="middle">${esc(o.xFmt(t))}</text>`;
    for (const b of o.bins) {
      const x0 = x(b.x0) + 0.75, x1 = x(b.x1) - 0.75;
      s += `<g class="row" data-tip="${esc(`${o.xFmt(b.x0)} to ${o.xFmt(b.x1)}<br><b>${fmt.sales(b.count)}</b>`)}">`;
      s += `<rect class="hit" x="${x(b.x0)}" y="${plot.y0}" width="${x(b.x1) - x(b.x0)}" height="${plot.y1 - plot.y0}"/>`;
      s += `<rect class="bar" x="${x0}" y="${y(b.count)}" width="${Math.max(x1 - x0, 1)}" height="${plot.y1 - y(b.count)}"/>`;
      s += `</g>`;
    }
    if (o.marker && o.marker.value != null) {
      const mx = x(o.marker.value);
      const right = mx > (plot.x0 + plot.x1) / 2;
      s += `<line class="marker" x1="${mx}" x2="${mx}" y1="${plot.y0 - 4}" y2="${plot.y1}"/>`;
      s += `<text class="marker-label halo" x="${right ? mx - 6 : mx + 6}" y="${plot.y0 + 8}" text-anchor="${right ? 'end' : 'start'}" font-size="${fs}">${esc(o.marker.label)}</text>`;
    }
    s += axisTitles(W, H, plot, o.xLabel, o.yLabel) + '</svg>';
    return s;
  });
}
