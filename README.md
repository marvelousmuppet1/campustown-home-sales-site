# College-Town Home Sales

**Live site: https://marvelousmuppet1.github.io/campustown-home-sales-site/**

An interactive analysis of 35,442 home sales near 11 university campuses, in 18 cities across 11 states, from March 2023 to March 2026. Every number on the site is computed in the visitor's browser from `data/college_town_home_sales.csv`.

## What the site answers

The site answers ten questions, each with a written answer and a chart:

| | Question | Chart |
|---|---|---|
| Q1 | Which city has the highest median sale price? | Bar |
| Q2 | Which city's mean sale price is furthest above its median (all rows)? | Dumbbell |
| Q3 | Which cities change rank by mean price when the $10K–$5M price rule is applied? | Slope |
| Q4 | How did each campus area's median price change from 2024 to 2025? | Diverging bar |
| Q5 | Which campus areas have the fastest and slowest median days on market? | Bar |
| Q6 | Which campus areas have the highest and lowest property tax burden? | Bar |
| Q7 | For a chosen number of bedrooms, which city is cheapest? | Bar (interactive) |
| Q8 | For a chosen price range, which city sells fastest? | Bar (interactive) |
| Q9 | For a chosen city and year, how many sales happened each month? | Column (interactive) |
| Q10 | For a chosen campus area, budget and bedroom minimum, how far from campus are the homes? | Histogram (interactive) |

The site also has:

- **Explore the market**: filters for campus area, city, year, bedrooms, price, distance to campus, year built, garage, basement and fireplace. The filters drive key numbers, a clickable map, a price trend line chart, a side-by-side comparison and a sortable table.
- **Shareable links**: the address bar always holds the current filters and Q7–Q10 settings, so a copied link opens the same view.
- **Light and dark modes**, and a layout that works on phones, tablets and desktops.
- **Insights**: how impossible prices change the results (P1), and what it was like to build the site with a coding agent (P2).

## Data notes

- **Price rule:** only sales from $10,000 to $5,000,000, inclusive, are analyzed. This removes 40 sales under $10,000 (one at $0) and 31 over $5,000,000 (up to $81,510,000), 71 of 35,442 in total. Q2, Q3 and Q9 use all rows, as those questions ask.
- **Days on market** = `contract_date` − `list_date`, only for sales with both dates. A blank date is never treated as zero.
- **Year and month** come from `sale_date`. Sales run from Mar 27, 2023 to Mar 25, 2026, so 2023 and 2026 are partial years. Six sales have no sale date.
- **Medians** are used unless a question asks for the mean. Price per square foot skips homes with a living area of 0 or blank.
- **Ties** are always reported in full. Q5, for example, has a four-way tie for fastest.
- **Missing values:** blank basement and fireplace values are treated as *Unknown*, never as *No*. Q6 uses only tax amounts above $0 and below 10% of the sale price.
- **No rows are removed for sharing a street address.** `listing_id` is the key.
- **City** means city and state together. **Campus area** means the `university` column.

## How it was built

- Built with **Claude Code on the web (Claude Opus 5.5)**. I directed the work, checked the numbers and reviewed the design in rounds. The commit history shows each round: the questions, the required features, the insights, three design rounds and this README.
- Every answer was checked against a separate pandas calculation, including Q7–Q10 at many different settings.
- Plain HTML, CSS and JavaScript with no build step. Charts are hand-drawn SVG in `js/charts.js`.
- [Leaflet](https://leafletjs.com/) 1.9.4 for the map (BSD-2-Clause, in `vendor/leaflet/`). Map tiles are © OpenStreetMap contributors and © CARTO.
- Fonts: [Lora](https://fonts.google.com/specimen/Lora) and [DM Sans](https://fonts.google.com/specimen/DM+Sans) from Google Fonts (SIL Open Font License), served from `fonts/`.

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/styles.css` | All styles, including the light and dark palettes |
| `js/data.js` | Loads and parses the CSV, plus statistics and formatting helpers |
| `js/charts.js` | The SVG chart library (bar, dumbbell, slope, column, histogram, line) |
| `js/explore.js` | Filters, map, comparison, table, shareable links and theme |
| `js/app.js` | Q1–Q10, Insights and the methods notes |
| `data/` | The dataset in five formats (unchanged) |
| `docs/data_description_sheet.md` | What every column means |

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
