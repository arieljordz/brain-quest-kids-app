'use strict';
/**
 * The owner's dashboard as one plain HTML page (Phase 6.0b): no JavaScript, no outside files.
 * Every value is escaped. The chart's hover text uses SVG <title>, which browsers show natively.
 */

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const missing = (n) => n === null || n === undefined;
const num = (n) => (missing(n) ? '–' : Math.round(n).toLocaleString('en-US'));
const pct = (r) => (missing(r) ? '–' : `${Math.round(r * 100)}%`);
const dec = (n, digits = 1) => (missing(n) ? '–' : n.toFixed(digits));
const shortDay = (day) => {
  const [, m, d] = day.split('-');
  return `${Number(d)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]}`;
};

const STYLE = `
:root {
  color-scheme: light;
  --surface: #ffffff; --page: #f6f6f4; --line: #e4e4e0;
  --text-primary: #191919; --text-secondary: #666666;
  --series-1: #257de0;
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --surface: #191919; --page: #111111; --line: #2e2e2e;
    --text-primary: #efefef; --text-secondary: #9c9c9c;
    --series-1: #338ced;
  }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--page); color: var(--text-primary);
  font: 15px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
main { max-width: 1080px; margin: 0 auto; padding: 24px 16px 48px; }
h1 { font-size: 24px; margin: 0 0 4px; }
h2 { font-size: 18px; margin: 32px 0 12px; }
h3 { font-size: 15px; margin: 20px 0 8px; }
p.note { color: var(--text-secondary); margin: 0 0 16px; font-size: 13px; }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.tile, .panel { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; }
.tile { padding: 14px 16px; }
.tile .value { font-size: 28px; font-weight: 650; font-variant-numeric: tabular-nums; }
.tile .label { color: var(--text-secondary); font-size: 13px; }
.panel { padding: 16px; overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { color: var(--text-secondary); font-weight: 600; font-size: 13px; }
td.n, th.n { text-align: right; white-space: nowrap; }
tr:last-child td { border-bottom: 0; }
svg { display: block; width: 100%; height: auto; }
svg text { fill: var(--text-secondary); font-size: 11px; font-family: inherit; }
svg .grid { stroke: var(--line); stroke-width: 1; }
svg .bar { fill: var(--series-1); }
svg .hit { fill: transparent; }
svg .day:hover .bar { opacity: 0.75; }
svg .peak { fill: var(--text-primary); font-weight: 600; }
details { margin-top: 12px; }
summary { cursor: pointer; color: var(--text-secondary); font-size: 13px; }
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
`;

function tile(value, label) {
  return `<div class="tile"><div class="value">${esc(value)}</div><div class="label">${esc(label)}</div></div>`;
}

/** Lessons per day as columns: one baseline, ≤24px wide, rounded data-end, hover title per day. */
function perDayChart(perDay) {
  const W = 1000;
  const H = 220;
  const left = 36;
  const right = 8;
  const top = 18;
  const bottom = 26;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const max = Math.max(...perDay.map((d) => d.lessons));
  const step = niceStep(max);
  const yMax = Math.max(step, Math.ceil(max / step) * step);
  const band = plotW / perDay.length;
  const barW = Math.min(24, band - 2); // 2px surface gap at least
  const y = (v) => top + plotH - (v / yMax) * plotH;
  const peakIndex = max > 0 ? perDay.findIndex((d) => d.lessons === max) : -1;

  const grid = [];
  for (let v = 0; v <= yMax; v += step) {
    grid.push(
      `<line class="grid" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/>` +
        `<text x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`,
    );
  }

  const bars = perDay.map((d, i) => {
    const x = left + i * band + (band - barW) / 2;
    const h = (d.lessons / yMax) * plotH;
    const base = top + plotH;
    const r = Math.min(4, h, barW / 2);
    const path =
      h > 0
        ? `<path class="bar" d="M${x},${base} V${base - h + r} Q${x},${base - h} ${x + r},${base - h} H${x + barW - r} Q${x + barW},${base - h} ${x + barW},${base - h + r} V${base} Z"/>`
        : '';
    const label = `${shortDay(d.day)}: ${num(d.lessons)} ${d.lessons === 1 ? 'lesson' : 'lessons'}`;
    const hit = `<rect class="hit" x="${left + i * band}" y="${top}" width="${band}" height="${plotH}"><title>${esc(label)}</title></rect>`;
    const dayLabel =
      (perDay.length - 1 - i) % 7 === 0 // every 7th day, counted back from the latest
        ? `<text x="${x + barW / 2}" y="${H - 8}" text-anchor="middle">${esc(shortDay(d.day))}</text>`
        : '';
    const peak =
      i === peakIndex
        ? `<text class="peak" x="${x + barW / 2}" y="${base - h - 5}" text-anchor="middle">${num(d.lessons)}</text>`
        : '';
    // The hit area sits on top of the column and is wider than it, so hovering anywhere in the day
    // shows its number.
    return `<g class="day">${path}${hit}</g>${dayLabel}${peak}`;
  });

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lessons finished per day, last ${perDay.length} days. Highest: ${num(max)}.">${grid.join('')}${bars.join('')}</svg>`;
}

/** A round gridline step giving about four lines. */
function niceStep(max) {
  if (max <= 4) return 1;
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw);
}

function table(head, rows) {
  const th = head.map(([label, n]) => `<th${n ? ' class="n"' : ''}>${esc(label)}</th>`).join('');
  const body = rows
    .map(
      (cells) =>
        `<tr>${cells.map(([v, n]) => `<td${n ? ' class="n"' : ''}>${esc(v)}</td>`).join('')}</tr>`,
    )
    .join('');
  return `<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>`;
}

/** The content release phones get (Phases 6.7a–6.7c). */
function questionsPanel(c) {
  if (!c?.release) {
    return '<p class="note">No release in the database yet: phones play the content built into the app.</p><p><a href="/dashboard/questions">Edit questions</a></p>';
  }
  const when = c.publishedAt
    ? `, published ${c.publishedAt.slice(0, 16).replace('T', ' ')} UTC`
    : '';
  return `<p>${esc(`Release ${num(c.release)}${when}: ${num(c.worlds)} worlds, ${num(c.lessons)} lessons, ${num(c.questions)} questions, ${num(c.quests)} quests, ${num(c.badges)} badges.`)}</p>
<p class="note">Phones get a new release the next time the game opens.</p>
<p><a href="/dashboard/questions">Edit questions</a></p>`;
}

function renderDashboard(d) {
  const t = d.totals;
  const totalLessons = d.perDay.reduce((sum, x) => sum + x.lessons, 0);

  const worlds = d.worlds
    .map(
      (w) => `
<h3>${esc(w.name)} · ${num(w.players)} players · ${num(w.crystalsLit)} crystals lit</h3>
<div class="panel">${table(
        [
          ['Lesson'],
          ['Players', true],
          ['Finishes', true],
          ['Avg best stars', true],
          ['First-try right', true],
          ['Avg minutes', true],
        ],
        w.lessons.map((l) => [
          [l.title],
          [num(l.players), true],
          [num(l.finishes), true],
          [dec(l.averageStars), true],
          [pct(l.accuracy), true],
          [dec(l.averageMinutes), true],
        ]),
      )}</div>`,
    )
    .join('');

  const quests = d.worlds.flatMap((w) =>
    w.quests.map((q) => [[`${w.name}: ${q.title}`], [num(q.installs), true]]),
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>BrainQuest Kids · Dashboard</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<h1>BrainQuest Kids</h1>
<p class="note">Anonymous play across every phone, as of ${esc(d.generatedAt.slice(0, 16).replace('T', ' '))} UTC. A player is one install of the game. Reload the page for fresh numbers.</p>

<div class="tiles">
${tile(num(t.installs), 'installs that played')}
${tile(num(t.active7), 'played in the last 7 days')}
${tile(num(t.active30), 'played in the last 30 days')}
${tile(num(t.lessonsFinished), 'lessons finished')}
${tile(num(t.crystalsLit), 'crystals lit')}
</div>
${t.removedInstalls ? `<p class="note">Includes ${num(t.removedInstalls)} installs removed after 12 months without play (kept as totals).</p>` : ''}

<h2>Lessons finished per day</h2>
<div class="panel">
${perDayChart(d.perDay)}
<p class="note">${num(totalLessons)} lessons in the last ${d.perDay.length} days, by each phone's own date. Hover a day for its number.</p>
<details><summary>Show as a table</summary>${table(
    [['Day'], ['Lessons', true]],
    d.perDay.map((x) => [[x.day], [num(x.lessons), true]]),
  )}</details>
</div>

<h2>Worlds and lessons</h2>
<p class="note">Players and finishes count every install; first-try right and minutes come from lessons played in the last 12 months.</p>
${worlds}

<h2>Hardest activities</h2>
<p class="note">Lowest share answered right on the first try, among activities answered at least 5 times.</p>
<div class="panel">${
    d.hardest.length
      ? table(
          [
            ['Lesson'],
            ['Question'],
            ['Answers', true],
            ['First-try right', true],
            ['Answer shown', true],
          ],
          d.hardest.map((a) => [
            [a.lessonTitle],
            [a.prompt || a.activityId],
            [num(a.answered), true],
            [pct(a.accuracy), true],
            [pct(a.revealedShare), true],
          ]),
        )
      : '<p class="note">Not enough answers yet.</p>'
  }</div>

<div class="cols">
<div><h2>Quests finished</h2><div class="panel">${table([['Quest'], ['Installs', true]], quests)}</div></div>
<div><h2>Badges won</h2><div class="panel">${table(
    [['Badge'], ['Installs', true]],
    d.badges.map((b) => [[b.name], [num(b.installs), true]]),
  )}</div></div>
</div>

<h2>Content</h2>
<div class="panel">${questionsPanel(d.content)}</div>

<h2>App versions</h2>
<div class="panel">${table(
    [['Version'], ['Installs', true], ['Played in the last 30 days', true]],
    d.versions.map((v) => [[v.version], [num(v.installs), true], [num(v.active30), true]]),
  )}</div>
</main>
</body>
</html>`;
}

module.exports = { renderDashboard, perDayChart, esc, STYLE };
