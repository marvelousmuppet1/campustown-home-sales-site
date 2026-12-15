# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-19: Part 1, first version of the site

- **Asked:** "ive done everything up to step 3, step 4 is different with using claude, and i am still waiting on my benefits to be approved but this project is due tonight. what do i do and tell me all the steps bc i have no idea what to do or how to do it in github please help, i need it to have my project tho and my link not the example"
- **Agent produced:** A one-page dashboard (`index.html`) that loads the CSV in the browser and shows median price, days on market and price per sq ft by city, with a campus filter. Claude could read my repository but not push to it, so I uploaded the file myself with GitHub's "Upload files".
- **Checked or changed:** I asked for a more neutral design ("change the design for what you gave me today so it looks more neutral and why is there blanks in the boxes, is it the right data"). The blank boxes happened because I opened the downloaded file on my computer, and browsers block a local page from loading the CSV. The agent added a message that explains this, and the live site showed the right numbers.

## 2026-12-14: Part 2, questions, features, insights and design rounds

- **Asked:** "im doing part 2 now, here is what i have to do. i got a 100% o paet 1" (with the Part 2 instructions attached), and then "can you just tell me step by step everythign ineed to do foe this proejct"
- **Agent produced:** Before building anything, it computed every answer in pandas as an answer key. Then it built the site in rounds, one commit each: Q1–Q10 with charts; the required features (filters, map, range sliders, feature filters, shareable links, comparison, sortable table, dark mode); Insights and Data & methods; and three design rounds (type and color; layout and controls; chart finish and phone layout).
- **Checked or changed:** Every answer on the site matched the pandas key, and Q7–Q10 matched at 14 extra settings, including ties and a budget over $5,000,000. Screenshots on desktop, tablet and phone caught several mistakes:
  - The first trend chart showed a "null Q0" point from the six sales with no sale date, and its line was filled solid black.
  - On the first fallback map, Champaign was hidden behind Lafayette and couldn't be clicked.
  - The results table made the page scroll sideways at tablet width.
  - Tick labels overlapped on phones.
  - Clicking a selected city again left its campus filter on.
  All of these were fixed before the final version.
