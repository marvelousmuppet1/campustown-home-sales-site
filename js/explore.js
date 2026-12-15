// Explore section: filters, key numbers, map, comparison, sortable table, shareable URL, theme.
const F = {}; // current filter state
const DEFAULTS = {
  campus: '', city: '', year: '', beds: '', pmin: PRICE_MIN, pmax: PRICE_MAX,
  dmin: 0, dmax: 15.5, ybmin: 1900, ybmax: 2026,
  garage: 'any', basement: 'any', fireplace: 'any',
  cmpA: 'city:Champaign, IL', cmpB: 'city:Madison, WI',
  sort: 'n', dir: 'desc'
};
// Q7–Q10 controls are also saved in the address.
const Q_PARAMS = { q7: 'q7-beds', q8min: 'q8-min', q8max: 'q8-max', q9city: 'q9-city', q9year: 'q9-year', q10campus: 'q10-campus', q10budget: 'q10-budget', q10beds: 'q10-beds' };

// ---------- filtering ----------
const matchFlag = (v, want) => want === 'any' || (want === 'yes' && v === true) || (want === 'no' && v === false) || (want === 'unknown' && v === null);
function filterRows({ ignoreLocation = false } = {}) {
  const bedsVal = F.beds === '' ? null : F.beds;
  return S.valid.filter(r =>
    (ignoreLocation || !F.campus || r.campus === F.campus) &&
    (ignoreLocation || !F.city || r.city === F.city) &&
    (!F.year || r.year === Number(F.year)) &&
    (bedsVal === null || (bedsVal === '6+' ? r.beds >= 6 : r.beds === Number(bedsVal))) &&
    r.price >= F.pmin && r.price <= F.pmax &&
    r.miles >= F.dmin && r.miles <= F.dmax &&
    ((F.ybmin <= DEFAULTS.ybmin && F.ybmax >= DEFAULTS.ybmax) || (r.yearBuilt !== null && r.yearBuilt >= F.ybmin && r.yearBuilt <= F.ybmax)) &&
    matchFlag(r.garage, F.garage) && matchFlag(r.basement, F.basement) && matchFlag(r.fireplace, F.fireplace)
  );
}
function summarize(rows) {
  return {
    n: rows.length,
    med: median(rows.map(r => r.price)),
    dom: median(rows.filter(r => r.dom !== null).map(r => r.dom)),
    ppsf: median(rows.filter(r => r.sqft > 0).map(r => r.price / r.sqft)),
    sqft: median(rows.filter(r => r.sqft > 0).map(r => r.sqft)),
    miles: median(rows.map(r => r.miles)),
    beds: median(rows.map(r => r.beds))
  };
}

// ---------- URL state ----------
function readURL() {
  const p = new URLSearchParams(location.search);
  for (const [k, d] of Object.entries(DEFAULTS)) {
    const v = p.get(k);
    F[k] = v === null ? d : typeof d === 'number' ? (Number.isNaN(Number(v)) ? d : Number(v)) : v;
  }
  for (const [k, id] of Object.entries(Q_PARAMS)) if (p.has(k)) $(id).value = p.get(k);
}
function writeURL() {
  const p = new URLSearchParams();
  for (const [k, d] of Object.entries(DEFAULTS)) if (String(F[k]) !== String(d)) p.set(k, F[k]);
  const qDefaults = { q7: '3', q8min: '200000', q8max: '400000', q9city: 'Champaign, IL', q9year: '2025', q10campus: 'University of Illinois Urbana-Champaign', q10budget: '400000', q10beds: '3' };
  for (const [k, id] of Object.entries(Q_PARAMS)) if ($(id).value !== qDefaults[k]) p.set(k, $(id).value);
  const qs = p.toString();
  history.replaceState(null, '', qs ? '?' + qs + location.hash : location.pathname + location.hash);
}

// ---------- dual range slider with number inputs ----------
function makeRange(prefix, key0, key1, { min, max, step, unit }) {
  const lo = $(prefix + '-lo'), hi = $(prefix + '-hi'), nlo = $(prefix + '-min'), nhi = $(prefix + '-max'), fill = $(prefix + '-fill');
  for (const el of [lo, hi, nlo, nhi]) { el.min = min; el.max = max; el.step = step; }
  const paint = () => {
    const a = (Number(lo.value) - min) / (max - min) * 100, b2 = (Number(hi.value) - min) / (max - min) * 100;
    fill.style.left = a + '%'; fill.style.width = (b2 - a) + '%';
  };
  const set = (a, b2) => {
    a = Math.min(Math.max(a, min), max); b2 = Math.min(Math.max(b2, min), max);
    F[key0] = a; F[key1] = b2;
    lo.value = a; hi.value = b2; nlo.value = a; nhi.value = b2;
    paint();
  };
  lo.addEventListener('input', () => { if (+lo.value > +hi.value) lo.value = hi.value; set(+lo.value, +hi.value); update(); });
  hi.addEventListener('input', () => { if (+hi.value < +lo.value) hi.value = lo.value; set(+lo.value, +hi.value); update(); });
  const fromNumbers = () => {
    let a = nlo.value === '' ? min : Number(nlo.value), b2 = nhi.value === '' ? max : Number(nhi.value);
    if (Number.isNaN(a) || Number.isNaN(b2)) return;
    if (a > b2) [a, b2] = [b2, a];
    set(a, b2); update();
  };
  nlo.addEventListener('change', fromNumbers); nhi.addEventListener('change', fromNumbers);
  return { sync: () => set(F[key0], F[key1]) };
}

// ---------- controls ----------
let ranges = [];
function setupFilters() {
  const campuses = [...new Set(S.all.map(r => r.campus))].sort();
  fillSelect($('f-campus'), [{ value: '', label: 'All campus areas' }, ...campuses.map(c => ({ value: c, label: c }))]);
  const years = [...new Set(S.valid.map(r => r.year))].filter(Boolean).sort();
  fillSelect($('f-year'), [{ value: '', label: 'All years' }, ...years.map(y => ({ value: y, label: y }))]);
  fillSelect($('f-beds'), [{ value: '', label: 'Any' }, ...[1, 2, 3, 4, 5].map(v => ({ value: v, label: String(v) })), { value: '6+', label: '6 or more' }]);
  for (const k of ['garage', 'basement', 'fireplace'])
    fillSelect($('f-' + k), ['any', 'yes', 'no', 'unknown'].map(v => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })));
  const opts = [
    ...campuses.map(c => ({ value: 'campus:' + c, label: c, group: 'Campus areas' })),
    ...[...new Set(S.all.map(r => r.city))].sort().map(c => ({ value: 'city:' + c, label: c, group: 'Cities' }))
  ];
  for (const id of ['cmp-a', 'cmp-b']) {
    $(id).innerHTML = ['Cities', 'Campus areas'].map(g => `<optgroup label="${g}">${opts.filter(o => o.group === g).map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</optgroup>`).join('');
  }
  ranges = [
    makeRange('r-dist', 'dmin', 'dmax', { min: 0, max: 15.5, step: 0.1 }),
    makeRange('r-yb', 'ybmin', 'ybmax', { min: 1900, max: 2026, step: 1 })
  ];
  const bind = (id, key, num) => $(id).addEventListener('change', () => {
    F[key] = num ? Number($(id).value) : $(id).value;
    if (key === 'campus' && F.city && cityCampus[F.city] !== F.campus) F.city = '';
    if (key === 'city' && F.city) F.campus = cityCampus[F.city];
    update();
  });
  bind('f-campus', 'campus'); bind('f-city', 'city'); bind('f-year', 'year'); bind('f-beds', 'beds');
  for (const k of ['garage', 'basement', 'fireplace']) bind('f-' + k, k);
  bind('cmp-a', 'cmpA'); bind('cmp-b', 'cmpB');
  const price = () => {
    let a = readMoney('f-pmin', PRICE_MIN), b2 = readMoney('f-pmax', PRICE_MAX);
    F.pmin = Math.max(a, PRICE_MIN); F.pmax = Math.min(b2, PRICE_MAX); update();
  };
  $('f-pmin').addEventListener('change', price); $('f-pmax').addEventListener('change', price);
  $('f-reset').addEventListener('click', () => {
    for (const k of Object.keys(DEFAULTS)) if (!['cmpA', 'cmpB', 'sort', 'dir'].includes(k)) F[k] = DEFAULTS[k];
    update();
  });
  $('f-copy').addEventListener('click', async () => {
    writeURL();
    try { await navigator.clipboard.writeText(location.href); flash('Link copied'); }
    catch { flash('Copy the address from your browser bar'); }
  });
  const icon = '<svg class="sort-icon" viewBox="0 0 10 14" aria-hidden="true"><path class="up" d="M5 0l4.5 5.5h-9z"/><path class="down" d="M5 14L.5 8.5h9z"/></svg>';
  document.querySelectorAll('#city-table th[data-k]').forEach(th => {
    th.innerHTML = `<span class="th-inner">${th.textContent}${icon}</span>`;
    th.addEventListener('click', () => sortBy(th.dataset.k));
    th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sortBy(th.dataset.k); } });
  });
  $('sort-mobile').addEventListener('change', () => { const [k, d] = $('sort-mobile').value.split(':'); F.sort = k; F.dir = d; update(); });
  for (const id of Object.values(Q_PARAMS)) $(id).addEventListener('change', writeURL);
}
function sortBy(k) {
  if (F.sort === k) F.dir = F.dir === 'asc' ? 'desc' : 'asc';
  else { F.sort = k; F.dir = k === 'city' || k === 'campus' ? 'asc' : 'desc'; }
  update();
}
function flash(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(flash.t); flash.t = setTimeout(() => t.classList.remove('show'), 2000);
}

// Put every control back in line with F.
function syncControls() {
  const cities = [...new Set(S.all.filter(r => !F.campus || r.campus === F.campus).map(r => r.city))].sort();
  fillSelect($('f-city'), [{ value: '', label: F.campus ? 'All cities in this area' : 'All cities' }, ...cities.map(c => ({ value: c, label: c }))]);
  $('f-campus').value = F.campus; $('f-city').value = F.city; $('f-year').value = F.year; $('f-beds').value = F.beds;
  for (const k of ['garage', 'basement', 'fireplace']) $('f-' + k).value = F[k];
  $('f-pmin').value = F.pmin; $('f-pmax').value = F.pmax;
  $('cmp-a').value = F.cmpA; $('cmp-b').value = F.cmpB;
  $('sort-mobile').value = `${F.sort}:${F.dir}`;
  ranges.forEach(r => r.sync());
}

// ---------- render ----------
let cityCampus = {}, cityCenter = {};
function update() {
  syncControls();
  const rows = filterRows();
  const k = summarize(rows);
  $('k-n').textContent = fmt.int(k.n);
  $('k-med').textContent = fmt.usd(k.med);
  $('k-dom').textContent = k.dom == null ? '–' : fmt.dec(k.dom) + ' days';
  $('k-ppsf').textContent = fmt.usd(k.ppsf);
  $('k-miles').textContent = k.miles == null ? '–' : fmt.dec(k.miles) + ' mi';
  $('k-scope').textContent = describeFilters();
  $('explore-empty').hidden = rows.length > 0;
  renderTrend(rows);
  renderTable(rows);
  renderCompare();
  renderMap();
  writeURL();
}
function describeFilters() {
  const parts = [];
  if (F.city) parts.push(F.city); else if (F.campus) parts.push(F.campus); else parts.push('All 18 cities');
  if (F.year) parts.push(F.year);
  if (F.beds) parts.push((F.beds === '6+' ? '6+' : F.beds) + ' bedrooms');
  if (F.pmin > PRICE_MIN || F.pmax < PRICE_MAX) parts.push(`${fmt.usdShort(F.pmin)}–${fmt.usdShort(F.pmax)}`);
  if (F.dmin > 0 || F.dmax < DEFAULTS.dmax) parts.push(`${F.dmin}–${F.dmax} mi from campus`);
  if (F.ybmin > DEFAULTS.ybmin || F.ybmax < DEFAULTS.ybmax) parts.push(`built ${F.ybmin}–${F.ybmax}`);
  for (const k of ['garage', 'basement', 'fireplace']) if (F[k] !== 'any') parts.push(`${k}: ${F[k]}`);
  return parts.join(' · ');
}

function renderTrend(rows) {
  const byQ = groupBy(rows.filter(r => r.year), r => `${r.year} Q${Math.ceil(r.month / 3)}`);
  const points = [...byQ].sort(([a], [b2]) => a.localeCompare(b2)).map(([q, rs]) => {
    const m = median(rs.map(r => r.price));
    return { label: q, value: m, tip: `<b>${q}</b><br>Median sale price: ${fmt.usd(m)}<br>Sales: ${fmt.int(rs.length)}` };
  });
  lineChart($('c-trend'), {
    title: 'Median sale price by quarter', xLabel: 'Quarter of sale', yLabel: 'Median sale price',
    fmt: fmt.usd, tickFmt: fmt.usdShort, points, emptyText: 'No sales match these filters. Try widening them or click Reset.'
  });
}

const COLS = [
  { k: 'city', label: 'City', f: r => r.city },
  { k: 'campus', label: 'Campus area', f: r => shortCampus(r.campus) },
  { k: 'n', label: 'Sales', f: r => fmt.int(r.n) },
  { k: 'med', label: 'Median price', f: r => fmt.usd(r.med) },
  { k: 'ppsf', label: 'Median $/sq ft', f: r => fmt.usd(r.ppsf) },
  { k: 'dom', label: 'Median days on market', f: r => r.dom == null ? '–' : fmt.dec(r.dom) },
  { k: 'sqft', label: 'Median sq ft', f: r => fmt.int(r.sqft) },
  { k: 'miles', label: 'Median miles to campus', f: r => fmt.dec(r.miles) }
];
function renderTable(rows) {
  const data = [...groupBy(rows, r => r.city)].map(([city, rs]) => ({ city, campus: cityCampus[city], ...summarize(rs) }));
  const dir = F.dir === 'asc' ? 1 : -1;
  data.sort((a, b2) => {
    const x = a[F.sort], y = b2[F.sort];
    if (typeof x === 'string') return x.localeCompare(y) * dir;
    if (x == null) return 1; if (y == null) return -1;
    return (x - y) * dir;
  });
  document.querySelectorAll('#city-table th[data-k]').forEach(th => {
    const on = th.dataset.k === F.sort;
    th.setAttribute('aria-sort', on ? (F.dir === 'asc' ? 'ascending' : 'descending') : 'none');
  });
  $('city-tbody').innerHTML = data.length
    ? data.map(r => `<tr class="${r.city === F.city ? 'selected' : ''}">${COLS.map(c => `<td data-label="${c.label}">${esc(c.f(r))}</td>`).join('')}</tr>`).join('')
    : `<tr class="empty-row"><td colspan="${COLS.length}">No sales match these filters. Try widening them or click Reset.</td></tr>`;
}

function rowsFor(sel) {
  const [type, name] = [sel.slice(0, sel.indexOf(':')), sel.slice(sel.indexOf(':') + 1)];
  return filterRows({ ignoreLocation: true }).filter(r => type === 'city' ? r.city === name : r.campus === name);
}
function renderCompare() {
  const name = s => s.slice(s.indexOf(':') + 1);
  const A = summarize(rowsFor(F.cmpA)), B = summarize(rowsFor(F.cmpB));
  const metrics = [
    { label: 'Median sale price', a: A.med, b: B.med, f: fmt.usd },
    { label: 'Number of sales', a: A.n, b: B.n, f: fmt.int },
    { label: 'Median days on market', a: A.dom, b: B.dom, f: v => v == null ? '–' : fmt.dec(v) + ' days' },
    { label: 'Median price per sq ft', a: A.ppsf, b: B.ppsf, f: fmt.usd },
    { label: 'Median living area', a: A.sqft, b: B.sqft, f: v => v == null ? '–' : fmt.int(v) + ' sq ft' },
    { label: 'Median miles to campus', a: A.miles, b: B.miles, f: v => v == null ? '–' : fmt.dec(v) + ' mi' }
  ];
  $('cmp-head-a').textContent = name(F.cmpA);
  $('cmp-head-b').textContent = name(F.cmpB);
  $('cmp-body').innerHTML = metrics.map(m => {
    const max = Math.max(m.a || 0, m.b || 0) || 1;
    const bar = (v, cls) => `<span class="cmp-bar ${cls}" style="width:${(v || 0) / max * 100}%"></span>`;
    return `<div class="cmp-row"><div class="cmp-label">${m.label}</div>
      <div class="cmp-cell"><span class="cmp-val">${m.f(m.a)}</span>${bar(m.a, 'a')}</div>
      <div class="cmp-cell"><span class="cmp-val">${m.f(m.b)}</span>${bar(m.b, 'b')}</div></div>`;
  }).join('');
}

// ---------- map ----------
let map = null, mapLayer = null, tiles = null;
function tileURL() {
  const dark = document.documentElement.dataset.theme === 'dark';
  return `https://{s}.basemaps.cartocdn.com/${dark ? 'dark_all' : 'light_all'}/{z}/{x}/{y}{r}.png`;
}
function selectCity(city) {
  // Clicking the selected city again clears both the city and its campus area.
  if (F.city === city) { F.city = ''; F.campus = ''; } else { F.city = city; F.campus = cityCampus[city]; }
  update();
}
function renderMap() {
  const counts = groupBy(filterRows({ ignoreLocation: true }), r => r.city);
  // Bigger circles first, so small cities stay on top and clickable.
  const cities = Object.keys(cityCenter).sort((a, b2) => (counts.get(b2) || []).length - (counts.get(a) || []).length);
  const maxN = Math.max(...cities.map(c => (counts.get(c) || []).length), 1);
  const info = c => {
    const rs = counts.get(c) || [];
    return `<b>${esc(c)}</b><br>${esc(cityCampus[c])}<br>Sales: ${fmt.int(rs.length)}<br>Median price: ${fmt.usd(median(rs.map(r => r.price)))}`;
  };
  const state = c => c === F.city ? 'selected' : (F.campus && cityCampus[c] !== F.campus) || (F.city && c !== F.city) ? 'dim' : '';
  if (window.L) {
    if (!map) {
      map = L.map('map', { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
      tiles = L.tileLayer(tileURL(), { maxZoom: 18, subdomains: 'abcd', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
      map.fitBounds(L.latLngBounds(cities.map(c => cityCenter[c])), { padding: [24, 24] });
      mapLayer = L.layerGroup().addTo(map);
    }
    mapLayer.clearLayers();
    for (const c of cities) {
      const n = (counts.get(c) || []).length;
      const m = L.circleMarker(cityCenter[c], { radius: 5 + 13 * Math.sqrt(n / maxN), className: 'city-marker ' + state(c), weight: 2 })
        .bindTooltip(info(c), { className: 'map-tip', direction: 'top', offset: [0, -6] })
        .on('click', () => selectCity(c))
        .on('keypress', e => { if (e.originalEvent.key === 'Enter') selectCity(c); });
      m.addTo(mapLayer);
    }
    const loc = F.city + '|' + F.campus;
    if (loc !== renderMap.lastLoc) {
      if (F.city) map.flyTo(cityCenter[F.city], 11, { duration: 0.6 });
      else if (F.campus) map.flyToBounds(L.latLngBounds(cities.filter(c => cityCampus[c] === F.campus).map(c => cityCenter[c])).pad(0.6), { duration: 0.6, maxZoom: 11 });
      else if (renderMap.lastLoc !== undefined) map.flyToBounds(L.latLngBounds(cities.map(c => cityCenter[c])), { padding: [24, 24], duration: 0.6 });
      renderMap.lastLoc = loc;
    }
  } else {
    // Fallback when the map library can't load: a simple dot map drawn in SVG.
    const el = $('map');
    const W = el.clientWidth || 600, H = el.clientHeight || 360, pad = 40;
    const lons = cities.map(c => cityCenter[c][1]), lats = cities.map(c => cityCenter[c][0]);
    const x = linear(Math.min(...lons), Math.max(...lons), pad, W - pad), y = linear(Math.min(...lats), Math.max(...lats), H - pad, pad);
    el.innerHTML = `<svg class="fallback-map" viewBox="0 0 ${W} ${H}" width="100%" height="100%" role="img" aria-label="Dot map of the 18 cities">` +
      cities.map(c => {
        const n = (counts.get(c) || []).length;
        return `<g class="fm-city ${state(c)}" data-city="${esc(c)}" data-tip="${esc(info(c))}" tabindex="0" role="button" aria-label="${esc(c)}">
          <circle cx="${x(cityCenter[c][1])}" cy="${y(cityCenter[c][0])}" r="${5 + 13 * Math.sqrt(n / maxN)}"/></g>`;
      }).join('') + '</svg>';
    el.querySelectorAll('.fm-city').forEach(g => {
      g.addEventListener('click', () => selectCity(g.dataset.city));
      g.addEventListener('keydown', e => { if (e.key === 'Enter') selectCity(g.dataset.city); });
    });
  }
}

// ---------- theme ----------
function setupTheme() {
  const btn = $('theme-toggle');
  const apply = t => {
    document.documentElement.dataset.theme = t;
    btn.setAttribute('aria-pressed', t === 'dark');
    btn.querySelector('.theme-label').textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
    if (tiles) tiles.setUrl(tileURL());
  };
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage unavailable */ }
  apply(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  btn.addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(t);
    try { localStorage.setItem('theme', t); } catch { /* ignore */ }
  });
}

function setupExplore() {
  for (const [city, rs] of groupBy(S.all, r => r.city)) {
    cityCampus[city] = rs[0].campus;
    cityCenter[city] = [median(rs.map(r => r.lat)), median(rs.map(r => r.lon))];
  }
  readURL();
  setupFilters();
  update();
}
