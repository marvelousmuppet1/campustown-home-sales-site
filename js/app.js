// Builds every section of the site from the data.
const S = { all: [], valid: [] };
const $ = id => document.getElementById(id);
const b = s => `<strong>${s}</strong>`;

// ---------- Q1: highest median sale price by city ----------
function renderQ1() {
  const rows = [...groupBy(S.valid, r => r.city)].map(([city, rs]) => ({ city, med: median(rs.map(r => r.price)), n: rs.length }))
    .sort((a, b) => b.med - a.med);
  const top = best(rows, 'med', 'max'), low = rows[rows.length - 1];
  $('a1').innerHTML = `${b(listJoin(top.map(t => t.city)))} has the highest median sale price: ${b(fmt.usd(top[0].med))}, from ${fmt.sales(top[0].n)}.
    ${rows[1].city} is close behind at ${fmt.usd(rows[1].med)}, and ${low.city} is lowest at ${fmt.usd(low.med)}.`;
  barChart($('c1'), {
    title: 'Median sale price by city', xLabel: 'Median sale price', yLabel: 'City',
    fmt: fmt.usd, tickFmt: fmt.usdShort,
    data: rows.map(r => ({ label: r.city, value: r.med, highlight: top.includes(r),
      tip: `<b>${r.city}</b><br>Median sale price: ${fmt.usd(r.med)}<br>Sales: ${fmt.int(r.n)}` }))
  });
}

// ---------- Q2: mean vs median gap, all rows ----------
function renderQ2() {
  const rows = [...groupBy(S.all, r => r.city)].map(([city, rs]) => {
    const p = rs.map(r => r.price);
    const mn = mean(p), md = median(p);
    return { city, rs, mean: mn, med: md, gap: (mn - md) / md * 100, n: rs.length };
  }).sort((a, b) => b.gap - a.gap);
  const top = best(rows, 'gap', 'max');
  const t = top[0];
  const prices = t.rs.map(r => r.price).sort((a, b) => b - a);
  const maxSale = prices[0];
  const meanWithout = mean(prices.slice(1));
  const gapWithout = (meanWithout - t.med) / t.med * 100;
  $('a2').innerHTML = `Using all rows, ${b(listJoin(top.map(x => x.city)))} has the largest gap: its mean of ${b(fmt.usd(t.mean))} is
    ${b(fmt.pct(t.gap))} above its median of ${b(fmt.usd(t.med))}. ${rows[1].city} is next at ${fmt.pct(rows[1].gap)}.
    <span class="explain">Why: a single sale recorded at ${b(fmt.usd(maxSale))} pulls the mean up, while the median ignores it. Without that one sale, ${t.city}'s
    mean would be ${fmt.usd(meanWithout)}, only ${fmt.pct(gapWithout)} above the median.</span>`;
  dumbbellChart($('c2'), {
    title: 'Mean vs. median sale price by city (all rows)', xLabel: 'Sale price', yLabel: 'City',
    tickFmt: fmt.usdShort,
    legend: '<span class="key key-a"></span>Median <span class="key key-b"></span>Mean',
    data: rows.map(r => ({ label: r.city, a: r.med, b: r.mean, valueLabel: fmt.signedPct(r.gap), highlight: top.includes(r),
      tip: `<b>${r.city}</b><br>Mean: ${fmt.usd(r.mean)}<br>Median: ${fmt.usd(r.med)}<br>Gap: ${fmt.signedPct(r.gap)} of median<br>Sales: ${fmt.int(r.n)}` }))
  });
}

// ---------- Q3: rank by mean, all rows vs valid prices ----------
function rankByMean(rows) {
  const means = [...groupBy(rows, r => r.city)].map(([city, rs]) => ({ city, mean: mean(rs.map(r => r.price)) }));
  const rank = {};
  for (const m of means) rank[m.city] = { rank: 1 + means.filter(o => o.mean > m.mean).length, mean: m.mean };
  return rank;
}
function renderQ3() {
  const A = rankByMean(S.all), V = rankByMean(S.valid);
  const cities = Object.keys(A);
  const changes = cities.filter(c => A[c].rank !== V[c].rank)
    .map(c => ({ city: c, from: A[c].rank, to: V[c].rank, moved: A[c].rank - V[c].rank }))
    .sort((x, y) => x.to - y.to);
  const desc = changes.map(c => `${b(c.city)} ${c.moved > 0 ? 'rises' : 'falls'} ${Math.abs(c.moved)} position${Math.abs(c.moved) > 1 ? 's' : ''} (from ${ordinal(c.from)} to ${ordinal(c.to)})`);
  $('a3').innerHTML = changes.length
    ? `${changes.length} ${changes.length === 1 ? 'city changes' : 'cities change'} rank when the price rule is applied: ${listJoin(desc)}. The other ${cities.length - changes.length} cities keep the same rank.`
    : 'No city changes rank.';
  slopeChart($('c3'), {
    title: 'Rank by mean sale price, all rows vs. $10,000–$5,000,000 only',
    leftHead: 'All rows', rightHead: '$10K–$5M only',
    yLabel: 'Rank (1 = highest mean)', xLabel: 'Price rule',
    data: cities.map(c => ({ label: c, left: A[c].rank, right: V[c].rank, highlight: A[c].rank !== V[c].rank,
      tip: `<b>${c}</b><br>All rows: rank ${A[c].rank}, mean ${fmt.usd(A[c].mean)}<br>$10K–$5M: rank ${V[c].rank}, mean ${fmt.usd(V[c].mean)}` }))
  });
}
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// ---------- Q4: percent change in median price 2024 -> 2025 by campus area ----------
function renderQ4() {
  const rows = [...groupBy(S.valid, r => r.campus)].map(([campus, rs]) => {
    const m24 = median(rs.filter(r => r.year === 2024).map(r => r.price));
    const m25 = median(rs.filter(r => r.year === 2025).map(r => r.price));
    return { campus, m24, m25, pct: (m25 - m24) / m24 * 100 };
  }).sort((a, b) => b.pct - a.pct);
  const top = best(rows, 'pct', 'max');
  const down = rows.filter(r => r.pct < 0);
  $('a4').innerHTML = `${b(listJoin(top.map(t => t.campus)))} had the largest increase: the median rose ${b(fmt.pct(top[0].pct))}, from ${fmt.usd(top[0].m24)} in 2024 to ${fmt.usd(top[0].m25)} in 2025.
    ${down.length ? `${down.length === 1 ? 'One campus area' : down.length + ' campus areas'} had a decrease: ${listJoin(down.map(d => `${b(d.campus)} (${b(fmt.signedPct(d.pct))}, ${fmt.usd(d.m24)} to ${fmt.usd(d.m25)})`))}.` : 'No campus area had a decrease.'}`;
  barChart($('c4'), {
    title: 'Change in median sale price, 2024 to 2025', xLabel: 'Percent change in median sale price', yLabel: 'Campus area',
    fmt: v => fmt.signedPct(v), tickFmt: v => fmt.signedPct(v, 0),
    data: rows.map(r => ({ label: shortCampus(r.campus), value: r.pct, highlight: top.includes(r) ? true : r.pct < 0 ? 'neg' : false,
      tip: `<b>${r.campus}</b><br>2024 median: ${fmt.usd(r.m24)}<br>2025 median: ${fmt.usd(r.m25)}<br>Change: ${fmt.signedPct(r.pct)}` }))
  });
}

// ---------- Q5: median days on market by campus area ----------
function renderQ5() {
  const rows = [...groupBy(S.valid.filter(r => r.dom !== null), r => r.campus)]
    .map(([campus, rs]) => ({ campus, dom: median(rs.map(r => r.dom)), n: rs.length }))
    .sort((a, b) => b.dom - a.dom);
  const slow = best(rows, 'dom', 'max'), fast = best(rows, 'dom', 'min');
  $('a5').innerHTML = `The slowest campus area is ${b(listJoin(slow.map(s => s.campus)))}, with a median of ${b(fmt.days(slow[0].dom))} on market.
    The fastest ${fast.length > 1 ? `is a ${fast.length}-way tie at ${b(fmt.days(fast[0].dom))}` : `is ${b(fast[0].campus)} at ${b(fmt.days(fast[0].dom))}`}${fast.length > 1 ? `: ${listJoin(fast.map(f => b(f.campus)))}` : ''}.`;
  barChart($('c5'), {
    title: 'Median days on market by campus area', xLabel: 'Median days on market (list to contract)', yLabel: 'Campus area',
    fmt: v => fmt.dec(v) + ' days', tickFmt: v => fmt.int(v),
    data: rows.map(r => ({ label: shortCampus(r.campus), value: r.dom, highlight: fast.includes(r) ? true : slow.includes(r) ? 'neg' : false,
      tip: `<b>${r.campus}</b><br>Median days on market: ${fmt.dec(r.dom)}<br>Sales with both dates: ${fmt.int(r.n)}` }))
  });
}

// ---------- Q6: property tax as a percent of sale price ----------
function renderQ6() {
  const ok = S.valid.filter(r => r.tax !== null && r.tax > 0 && r.tax < 0.1 * r.price);
  const rows = [...groupBy(ok, r => r.campus)].map(([campus, rs]) => {
    const t = sum(rs.map(r => r.tax)), p = sum(rs.map(r => r.price));
    return { campus, t, p, pct: t / p * 100, n: rs.length };
  }).sort((a, b) => b.pct - a.pct);
  const hi = best(rows, 'pct', 'max'), lo = best(rows, 'pct', 'min');
  $('a6').innerHTML = `${b(listJoin(hi.map(h => h.campus)))} has the highest tax burden: annual property tax equals ${b(fmt.pct(hi[0].pct, 2))} of total sale price.
    ${b(listJoin(lo.map(l => l.campus)))} has the lowest, at ${b(fmt.pct(lo[0].pct, 2))}. This uses ${fmt.int(ok.length)} sales with a valid price and a tax amount above $0 and below 10% of the price.`;
  barChart($('c6'), {
    title: 'Annual property tax as a percent of sale price', xLabel: 'Total annual tax ÷ total sale price', yLabel: 'Campus area',
    fmt: v => fmt.pct(v, 2), tickFmt: v => fmt.pct(v, 1),
    data: rows.map(r => ({ label: shortCampus(r.campus), value: r.pct, highlight: hi.includes(r) ? true : lo.includes(r) ? 'neg' : false,
      tip: `<b>${r.campus}</b><br>Total tax: ${fmt.usd(r.t)}<br>Total sale price: ${fmt.usd(r.p)}<br>Tax burden: ${fmt.pct(r.pct, 2)}<br>Sales used: ${fmt.int(r.n)}` }))
  });
}

// ---------- Q7: lowest median price for an exact bedroom count ----------
function renderQ7() {
  const beds = Number($('q7-beds').value);
  const rs = S.valid.filter(r => r.beds === beds);
  const rows = [...groupBy(rs, r => r.city)].map(([city, g]) => ({ city, med: median(g.map(r => r.price)), n: g.length }))
    .sort((a, b) => a.med - b.med);
  const allCities = [...new Set(S.valid.map(r => r.city))].sort();
  const missing = allCities.filter(c => !rows.some(r => r.city === c));
  const low = best(rows, 'med', 'min');
  $('a7').innerHTML = rows.length
    ? `For homes with exactly ${b(beds + ' bedroom' + (beds === 1 ? '' : 's'))}, ${b(listJoin(low.map(l => l.city)))} ${low.length > 1 ? 'tie for' : 'has'} the lowest median sale price: ${b(fmt.usd(low[0].med))}
       (${listJoin(low.map(l => fmt.sales(l.n)))}). ${fmt.sales(rs.length)} in ${rows.length} ${rows.length === 1 ? 'city' : 'cities'} ${rs.length === 1 ? 'has' : 'have'} this bedroom count.
       ${missing.length ? `<span class="explain">No ${beds}-bedroom sales in: ${missing.join('; ')}.</span>` : ''}`
    : `There are no sales with exactly ${beds} bedrooms. Try another number.`;
  barChart($('c7'), {
    title: `Median sale price of ${beds}-bedroom homes by city`, xLabel: 'Median sale price', yLabel: 'City',
    fmt: fmt.usd, tickFmt: fmt.usdShort, emptyText: `No ${beds}-bedroom sales match. Try another number of bedrooms.`,
    data: rows.map(r => ({ label: r.city, value: r.med, valueLabel: `${fmt.usd(r.med)} · ${fmt.sales(r.n)}`, highlight: low.includes(r),
      tip: `<b>${r.city}</b><br>${beds}-bedroom median: ${fmt.usd(r.med)}<br>Sales: ${fmt.int(r.n)}` }))
  });
}

// ---------- Q8: shortest median days on market in a price range ----------
function readMoney(id, fallback) {
  const v = Number(String($(id).value).replace(/[$,\s]/g, ''));
  return $(id).value === '' || Number.isNaN(v) ? fallback : v;
}
function renderQ8() {
  const lo = readMoney('q8-min', PRICE_MIN), hi = readMoney('q8-max', PRICE_MAX);
  const rs = S.valid.filter(r => r.dom !== null && r.price >= lo && r.price <= hi);
  const rows = [...groupBy(rs, r => r.city)].map(([city, g]) => ({ city, dom: median(g.map(r => r.dom)), n: g.length }))
    .sort((a, b) => a.dom - b.dom || a.city.localeCompare(b.city));
  const fast = best(rows, 'dom', 'min');
  const range = `${fmt.usd(Math.max(lo, PRICE_MIN))} to ${fmt.usd(Math.min(hi, PRICE_MAX))}`;
  $('a8').innerHTML = lo > hi ? 'The minimum price is above the maximum. Swap them to see results.'
    : rows.length
      ? `For sales from ${b(range)}, ${b(listJoin(fast.map(f => f.city)))} ${fast.length > 1 ? `tie for the shortest median days on market, at ${b(fmt.days(fast[0].dom))} each` : `has the shortest median days on market: ${b(fmt.days(fast[0].dom))}`}
         (${listJoin(fast.map(f => fmt.sales(f.n)))}). In total, ${fmt.sales(rs.length)} in this range ${rs.length === 1 ? 'has' : 'have'} both a list and a contract date.`
      : `No sales from ${range} have both a list date and a contract date.`;
  barChart($('c8'), {
    title: `Median days on market by city, ${range}`, xLabel: 'Median days on market (list to contract)', yLabel: 'City',
    fmt: v => fmt.dec(v) + ' days', tickFmt: v => fmt.int(v), emptyText: 'No sales match this price range.',
    data: lo > hi ? [] : rows.map(r => ({ label: r.city, value: r.dom, valueLabel: `${fmt.dec(r.dom)} days · ${fmt.sales(r.n)}`, highlight: fast.includes(r),
      tip: `<b>${r.city}</b><br>Median days on market: ${fmt.dec(r.dom)}<br>Sales used: ${fmt.int(r.n)}` }))
  });
}

// ---------- Q9: sales per month for a city and year (all rows) ----------
function renderQ9() {
  const city = $('q9-city').value, year = Number($('q9-year').value);
  const rs = S.all.filter(r => r.city === city && r.year === year);
  const counts = MONTHS.map((m, i) => ({ month: m, n: rs.filter(r => r.month === i + 1).length }));
  const top = best(counts, 'n', 'max').filter(c => c.n > 0);
  const range = S.dateRange;
  const partial = year === range.minYear || year === range.maxYear;
  $('a9').innerHTML = rs.length
    ? `${b(city)} recorded ${b(fmt.sales(rs.length))} in ${year}. The busiest month was ${b(listJoin(top.map(t => t.month)))}, with ${b(fmt.sales(top[0].n))}${top.length > 1 ? ' each' : ''}.
       ${partial ? `<span class="explain">${year} is a partial year: the data covers sales from ${range.minLabel} to ${range.maxLabel}.</span>` : ''}`
    : `${city} has no recorded sales in ${year}.`;
  columnChart($('c9'), {
    title: `Sales per month, ${city}, ${year}`, xLabel: 'Month of sale', yLabel: 'Number of sales', fmt: fmt.int,
    emptyText: `${city} has no recorded sales in ${year}.`,
    data: rs.length ? counts.map(c => ({ label: c.month.slice(0, 3), shortLabel: c.month[0], value: c.n, highlight: top.includes(c),
      tip: `<b>${c.month} ${year}</b><br>${fmt.sales(c.n)}` })) : []
  });
}

// ---------- Q10: median distance to campus for a budget and bedroom minimum ----------
function renderQ10() {
  const campus = $('q10-campus').value;
  const budget = readMoney('q10-budget', PRICE_MAX);
  const minBeds = Number($('q10-beds').value) || 0;
  const rs = S.valid.filter(r => r.campus === campus && r.price <= budget && r.beds >= minBeds);
  const med = median(rs.map(r => r.miles));
  $('a10').innerHTML = rs.length
    ? `Near ${b(campus)}, ${b(fmt.sales(rs.length))} ${rs.length === 1 ? 'was' : 'were'} at or under ${b(fmt.usd(Math.min(budget, PRICE_MAX)))} with ${b(minBeds + ' or more bedrooms')}.
       Their median distance to campus is ${b(fmt.dec(med) + ' miles')}.`
    : `No sales near ${campus} match a budget of ${fmt.usd(budget)} with ${minBeds} or more bedrooms. Try a higher budget or fewer bedrooms.`;
  const step = 0.5, maxMi = Math.ceil(Math.max(...S.valid.map(r => r.miles)) / step) * step;
  const bins = [];
  for (let x0 = 0; x0 < maxMi; x0 += step) bins.push({ x0, x1: x0 + step, count: 0 });
  for (const r of rs) bins[Math.min(Math.floor(r.miles / step), bins.length - 1)].count++;
  let last = bins.length; while (last > 1 && bins[last - 1].count === 0) last--;
  histogram($('c10'), {
    title: `Distance to campus of matching sales, ${shortCampus(campus)}`, xLabel: 'Miles to campus (straight line)', yLabel: 'Number of sales',
    xFmt: v => +v.toFixed(1) + ' mi', emptyText: 'No sales match these settings.',
    bins: rs.length ? bins.slice(0, Math.max(last, 4)) : [], marker: { value: med, label: `Median ${fmt.dec(med)} mi` }
  });
}

// ---------- Insights P1 and methods notes ----------
function renderInsights() {
  const under = S.all.filter(r => r.price < PRICE_MIN), over = S.all.filter(r => r.price > PRICE_MAX);
  const meanAll = mean(S.all.map(r => r.price)), meanV = mean(S.valid.map(r => r.price));
  const medAll = median(S.all.map(r => r.price)), medV = median(S.valid.map(r => r.price));
  const maxSale = Math.max(...S.all.map(r => r.price)), zero = S.all.filter(r => r.price === 0).length;
  const rows = [...groupBy(S.all, r => r.city)].map(([city, rs]) => {
    const v = rs.filter(r => r.valid);
    const mA = mean(rs.map(r => r.price)), mV = mean(v.map(r => r.price));
    return { city, removed: rs.length - v.length, mA, mV, chg: (mV - mA) / mA * 100, dA: median(rs.map(r => r.price)), dV: median(v.map(r => r.price)) };
  }).filter(r => r.removed > 0).sort((a, b2) => a.chg - b2.chg);
  const ath = rows[0];
  const A = rankByMean(S.all), V = rankByMean(S.valid);
  const maxMedShift = Math.max(...rows.map(r => Math.abs(r.dV - r.dA)));
  $('p1-text').innerHTML = `The data sheet warns that some prices are impossible. ${fmt.int(under.length)} sales are under $10,000, including ${zero === 1 ? 'one' : fmt.int(zero)} at $0,
    and ${fmt.int(over.length)} are over $5,000,000, up to ${fmt.usd(maxSale)}. I handled this the way the project asks: every figure uses only sales from $10,000 to $5,000,000, except Q2, Q3 and Q9, which ask for all rows.
    The rule removes ${fmt.int(under.length + over.length)} of ${fmt.int(S.all.length)} sales, only ${fmt.pct((under.length + over.length) / S.all.length * 100)}, but it changes the results more than that suggests.
    Across all sales, the mean falls from ${b(fmt.usd(meanAll))} to ${b(fmt.usd(meanV))}, while the median stays at ${b(fmt.usd(medV))}${medAll === medV ? ' both ways' : ` (${fmt.usd(medAll)} before)`}.
    The effect is concentrated in a few cities. ${ath.city}'s mean drops ${b(fmt.pct(Math.abs(ath.chg)))}, from ${fmt.usd(ath.mA)} to ${fmt.usd(ath.mV)}, which moves it from ${ordinal(A[ath.city].rank)} to ${ordinal(V[ath.city].rank)} in the mean-price ranking (Q3).
    No city's median moves by more than ${fmt.usd(maxMedShift)}. That is why the site reports medians: a single bad price can move a mean by tens of thousands of dollars, while the median barely notices. The table and chart show the ${rows.length} cities that lost at least one sale to the rule.`;
  $('p1-tbody').innerHTML = rows.map(r => `<tr><td data-label="City">${r.city}</td><td data-label="Sales removed">${r.removed}</td><td data-label="Mean, all rows">${fmt.usd(r.mA)}</td>
    <td data-label="Mean, $10K–$5M">${fmt.usd(r.mV)}</td><td data-label="Change in mean">${fmt.signedPct(r.chg)}</td><td data-label="Median, all rows">${fmt.usd(r.dA)}</td><td data-label="Median, $10K–$5M">${fmt.usd(r.dV)}</td></tr>`).join('');
  dumbbellChart($('c-p1'), {
    title: 'Mean sale price before and after the price rule', xLabel: 'Mean sale price', yLabel: 'City', tickFmt: fmt.usdShort,
    legend: '<span class="key key-a"></span>$10K–$5M only <span class="key key-b"></span>All rows',
    data: rows.map((r, i) => ({ label: r.city, a: r.mV, b: r.mA, valueLabel: fmt.signedPct(r.chg), highlight: i === 0,
      tip: `<b>${r.city}</b><br>Mean, all rows: ${fmt.usd(r.mA)}<br>Mean, $10K–$5M: ${fmt.usd(r.mV)}<br>Sales removed: ${r.removed}` }))
  });
  $('m-excluded').textContent = `This leaves out ${fmt.int(under.length)} sales under $10,000 and ${fmt.int(over.length)} over $5,000,000, ${fmt.int(under.length + over.length)} of ${fmt.int(S.all.length)} in total.`;
  const noDate = S.all.filter(r => !r.saleDate).length;
  $('m-dates').textContent = `Sales run from ${S.dateRange.minLabel} to ${S.dateRange.maxLabel}, so ${S.dateRange.minYear} and ${S.dateRange.maxYear} are partial years. ${noDate} sales have no sale date and are left out of anything by year or month.`;
}

// ---------- controls for Q7-Q10 ----------
function fillSelect(sel, options, value) {
  sel.innerHTML = options.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
  if (value !== undefined) sel.value = value;
}
function setupQuestionControls() {
  const beds = [...new Set(S.valid.map(r => r.beds))].filter(v => v !== null).sort((a, b) => a - b);
  fillSelect($('q7-beds'), beds.map(v => ({ value: v, label: v + (v === 1 ? ' bedroom' : ' bedrooms') })), 3);
  const cities = [...new Set(S.all.map(r => r.city))].sort();
  fillSelect($('q9-city'), cities.map(c => ({ value: c, label: c })), 'Champaign, IL');
  const years = [...new Set(S.all.map(r => r.year))].filter(Boolean).sort();
  fillSelect($('q9-year'), years.map(y => ({ value: y, label: y })), 2025);
  const campuses = [...new Set(S.all.map(r => r.campus))].sort();
  fillSelect($('q10-campus'), campuses.map(c => ({ value: c, label: c })), 'University of Illinois Urbana-Champaign');
  const wire = (ids, fn) => ids.forEach(id => { $(id).addEventListener('input', fn); $(id).addEventListener('change', fn); });
  wire(['q7-beds'], renderQ7);
  wire(['q8-min', 'q8-max'], renderQ8);
  wire(['q9-city', 'q9-year'], renderQ9);
  wire(['q10-campus', 'q10-budget', 'q10-beds'], renderQ10);
}

function dateRangeInfo() {
  const dates = S.all.map(r => r.saleDate).filter(Boolean).sort();
  const label = d => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return { minYear: +dates[0].slice(0, 4), maxYear: +dates[dates.length - 1].slice(0, 4), minLabel: label(dates[0]), maxLabel: label(dates[dates.length - 1]) };
}

// ---------- start ----------
setupTheme();
loadSales('data/college_town_home_sales.csv')
  .then(rows => {
    S.all = rows;
    S.valid = rows.filter(r => r.valid);
    S.dateRange = dateRangeInfo();
    document.body.classList.remove('loading');
    setupQuestionControls();
    setupExplore();
    [renderQ1, renderQ2, renderQ3, renderQ4, renderQ5, renderQ6, renderQ7, renderQ8, renderQ9, renderQ10, renderInsights].forEach(f => f());
  })
  .catch(err => {
    $('loading').classList.add('error');
    $('loading').innerHTML = location.protocol === 'file:'
      ? 'The data loads only from the live site. Open this page from its GitHub Pages address.'
      : `Sorry, the data could not be loaded (${esc(err.message)}). Please refresh the page.`;
  });
