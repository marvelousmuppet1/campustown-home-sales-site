// Loading, parsing and summarizing the college-town home sales data.
// Every number on the site is computed from data/college_town_home_sales.csv by these functions.

const PRICE_MIN = 10000;
const PRICE_MAX = 5000000;

// Short names for the 11 campus areas, used where space is tight (chart labels).
const CAMPUS_SHORT = {
  'Purdue University': 'Purdue',
  'The Pennsylvania State University': 'Penn State',
  'The University of Iowa': 'Iowa',
  'The University of North Carolina at Chapel Hill': 'UNC Chapel Hill',
  'University of California, Davis': 'UC Davis',
  'University of Florida': 'Florida',
  'University of Georgia': 'Georgia',
  'University of Illinois Urbana-Champaign': 'Illinois',
  'University of Michigan': 'Michigan',
  'University of Virginia': 'Virginia',
  'University of Wisconsin-Madison': 'UW–Madison'
};
const shortCampus = u => CAMPUS_SHORT[u] || u;

// CSV parser that handles quoted fields containing commas, quotes and line breaks.
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const DAY_MS = 86400000;
const toNum = s => (s === '' ? null : Number(s));
const toFlag = s => (s === '' ? null : Number(s) === 1); // null = not reported

async function loadSales(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const [head, ...body] = parseCSV(await res.text());
  const c = Object.fromEntries(head.map((h, i) => [h, i]));
  const out = [];
  for (const f of body) {
    if (f.length < head.length) continue;
    const price = toNum(f[c.sale_price]);
    const sale = f[c.sale_date], list = f[c.list_date], contract = f[c.contract_date];
    out.push({
      id: f[c.listing_id],
      city: `${f[c.city]}, ${f[c.state]}`,
      campus: f[c.university],
      lat: Number(f[c.latitude]),
      lon: Number(f[c.longitude]),
      miles: Number(f[c.miles_to_campus]),
      price,
      valid: price !== null && price >= PRICE_MIN && price <= PRICE_MAX,
      saleDate: sale || null,
      year: sale ? Number(sale.slice(0, 4)) : null,
      month: sale ? Number(sale.slice(5, 7)) : null,
      // Days on market: contract date minus list date, only when both exist.
      dom: list && contract ? Math.round((Date.parse(contract) - Date.parse(list)) / DAY_MS) : null,
      beds: toNum(f[c.beds]),
      sqft: toNum(f[c.living_area_sqft]),
      yearBuilt: toNum(f[c.year_built]),
      garage: toFlag(f[c.has_garage]),
      basement: toFlag(f[c.has_basement]),
      fireplace: toFlag(f[c.has_fireplace]),
      tax: toNum(f[c.tax_annual_amount])
    });
  }
  return out;
}

// ---------- statistics ----------
function median(values) {
  const v = values.filter(x => x !== null && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
function mean(values) {
  const v = values.filter(x => x !== null && !Number.isNaN(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function sum(values) { return values.reduce((a, b) => a + (b || 0), 0); }
function groupBy(rows, keyFn) {
  const m = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}
// Every item whose value equals the best value (ties are all reported).
function best(items, key, dir = 'max') {
  const vals = items.map(i => i[key]).filter(v => v !== null);
  if (!vals.length) return [];
  const target = dir === 'max' ? Math.max(...vals) : Math.min(...vals);
  return items.filter(i => i[key] === target);
}

// ---------- formatting ----------
const fmt = {
  usd: v => (v == null ? '–' : '$' + Math.round(v).toLocaleString('en-US')),
  usdShort: v => {
    if (v == null) return '–';
    const a = Math.abs(v);
    if (a >= 1e6) return '$' + +(v / 1e6).toFixed(a % 1e6 === 0 ? 0 : 1) + 'M';
    if (a >= 1e3) return '$' + Math.round(v / 1e3) + 'K';
    return '$' + v;
  },
  int: v => (v == null ? '–' : Math.round(v).toLocaleString('en-US')),
  sales: v => (v == null ? '–' : Math.round(v).toLocaleString('en-US') + (Math.round(v) === 1 ? ' sale' : ' sales')),
  dec: (v, d = 1) => (v == null ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })),
  pct: (v, d = 1) => (v == null ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%'),
  signedPct: (v, d = 1) => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d) + '%'),
  days: v => (v == null ? '–' : v.toFixed(1) + ' days'),
  miles: v => (v == null ? '–' : v.toFixed(1) + ' mi')
};

// Joins names as "A", "A and B" or "A, B and C".
function listJoin(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
